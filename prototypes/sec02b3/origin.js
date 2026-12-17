'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const manifest=require('./public/manifest.json');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function createLab(keyDir){
 let shell=1,version=1,broken=false,ttl=86400000,lease=86400000,sessionTTL=3600000,delay=0;
 const keyFile=keyDir&&path.join(keyDir,'root.pem');
 function rootKey(){if(keyFile&&fs.existsSync(keyFile))return crypto.createPrivateKey(fs.readFileSync(keyFile));const k=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey;if(keyFile)fs.writeFileSync(keyFile,k.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'});return k}
 const root=rootKey(),jwk=crypto.createPublicKey(root).export({format:'jwk'});
 const wrap=(value,key)=>{const body=Buffer.from(JSON.stringify(value)).toString('base64url');return {body,signature:crypto.sign('sha256',Buffer.from(body),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')}};
 let signer,cert;
 function rotate(){signer=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey;cert=wrap({schema:1,kind:'signer',key:crypto.createPublicKey(signer).export({format:'jwk'}),expires:Date.now()+30*86400000},root)}
 rotate();
 const sign=value=>({...wrap(value,signer),cert});
 const readers=new Map(),sessions=new Map();
 const register=()=>{const code=crypto.randomBytes(32).toString('hex');readers.set(hash(code),{id:crypto.randomUUID(),grants:new Map(),epoch:0});return code};
 function grant(code,book,{done=[],reopened=[],prepared=null,paused=null,historical=false,images=[]}={}){const r=readers.get(hash(code));if(!r)throw Error('identity');r.grants.set(book,{done,reopened,prepared,paused,historical,images});r.epoch++}
 const files={'/':'index.html','/app.js':'app.js','/manifest.json':'manifest.json','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js'};
 const server=http.createServer(async(req,res)=>{
 const reply=(status,body,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(body):body)};
 const auth=()=>{const token=(req.headers.authorization||'').replace(/^Bearer /,'');const s=sessions.get(token);return s&&s.expires>Date.now()&&s.version===version&&s.epoch===s.reader.epoch?s:null};
 if(req.method==='POST'&&req.url==='/session'){let body='';for await(const c of req){body+=c;if(body.length>4096)return reply(413,{error:'size'})}let code;try{code=JSON.parse(body).code}catch{return reply(400,{error:'body'})}const r=typeof code==='string'&&readers.get(hash(code));if(!r)return reply(401,{error:'identity'});const token=crypto.randomBytes(32).toString('hex'),s={reader:r,version,epoch:r.epoch,expires:Date.now()+sessionTTL};sessions.set(token,s);return reply(200,{token,lease:sign({schema:1,kind:'lease',reader:r.id,version,epoch:r.epoch,issued:Date.now(),expires:Date.now()+lease})})}
 if(req.method==='POST'&&req.url==='/reconcile'){let body='';for await(const c of req){body+=c;if(body.length>16384)return reply(413,{error:'size'})}let e,v;try{e=JSON.parse(body);const cert=JSON.parse(Buffer.from(e.cert.body,'base64url'));if(!crypto.verify('sha256',Buffer.from(e.cert.body),{key:crypto.createPublicKey(root),dsaEncoding:'ieee-p1363'},Buffer.from(e.cert.signature,'base64url'))||cert.expires<=Date.now())throw Error();if(!crypto.verify('sha256',Buffer.from(e.body),{key:crypto.createPublicKey({key:cert.key,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(e.signature,'base64url')))throw Error();v=JSON.parse(Buffer.from(e.body,'base64url'))}catch{return reply(401,{error:'receipt'})}const r=[...readers.values()].find(r=>r.id===v.reader);if(!r||v.kind!=='lease'||v.version!==version||v.epoch!==r.epoch||v.expires<=Date.now())return reply(401,{error:'revoked'});return reply(200,{ok:true})}
 if(req.method==='POST'&&req.url==='/logout'){sessions.delete((req.headers.authorization||'').replace(/^Bearer /,''));return reply(200,{ok:true})}
 if(req.method!=='GET')return reply(405,{error:'method'});
 const assetURL=new URL(req.url,'http://localhost');const assetPath=assetURL.pathname;const requestedShell=assetURL.searchParams.get('shell');if(Object.hasOwn(files,assetPath)&&(!assetURL.search||assetURL.search==='?shell='+shell)){if(broken&&assetPath==='/app.js')return reply(503,{error:'install'});let body=fs.readFileSync(path.join(__dirname,'public',files[assetPath]),'utf8');if(assetPath==='/sw.js')body=body.replace('__VERSION__',String(shell));if(assetPath==='/app.js')body=body.replace('__PUBLIC_KEY__',JSON.stringify(jwk)).replace('__SHELL__',String(shell));if(assetPath==='/')body=body.replace('</h1>','</h1><p id="release">Shell '+shell+(shell===2?' · leitura experimental':' · catálogo clássico')+'</p>');return reply(200,body,assetPath==='/'?'text/html':assetPath.endsWith('.js')?'text/javascript':'application/manifest+json')}
 const m=/^\/content\/(synthetic-[ab])\/([1-3])\/(music|narrative|image)$/.exec(req.url);if(!m)return reply(404,{error:'not found'});
 const s=auth();if(!s)return reply(401,{error:'session'});
 const [,book,num,kind]=m,n=Number(num),b=manifest.books.find(x=>x.id===book),g=s.reader.grants.get(book);
 if(!b?.units.some(u=>u.index===n)||!g)return reply(403,{error:'locked'});
 let prefix=0;while(g.done.includes(prefix+1)&&!g.reopened.includes(prefix+1))prefix++;
 const allowed=kind==='music'?(n<=prefix||n===prefix+1&&(n===g.prepared||n===g.paused)):kind==='narrative'?n<=prefix:n<=prefix&&g.images.includes(n);
 if(!allowed)return reply(403,{error:'locked'});
 const payload=kind==='music'?{playlistKey:book+':'+n,tracks:[{id:'fake-1',seconds:60,offsetMs:0},{id:'fake-2',seconds:90,offsetMs:60000}],markers:[{id:'cue-1',offsetMs:60000}]}:kind==='image'?{alt:'SYNTH_IMAGE_'+book+'_'+n,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="blue"/></svg>'}:{text:'SYNTH_PROTECTED_'+book+'_'+n};
 if(delay)await new Promise(r=>setTimeout(r,delay));
 if(s.reader.grants.get(book)!==g)return reply(403,{error:'changed authorization'});if(auth()!==s)return reply(401,{error:'session'});
 return reply(200,sign({schema:1,reader:s.reader.id,version:s.version,epoch:s.epoch,book,unit:n,kind,issued:Date.now(),expires:Date.now()+ttl,payload}));
 });
 return {server,register,grant,revoke:code=>{const r=readers.get(hash(code));if(r)r.epoch++},rotate,configure:o=>{if(o.shell!==undefined)shell=o.shell;if(o.lease!==undefined)lease=o.lease;if(o.sessionTTL!==undefined)sessionTTL=o.sessionTTL;if(o.version!==undefined)version=o.version;if(o.broken!==undefined)broken=o.broken;if(o.ttl!==undefined)ttl=o.ttl;if(o.delay!==undefined)delay=o.delay}};
}
module.exports={createLab};
