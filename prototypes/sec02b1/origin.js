'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const manifest=require('./public/manifest.json');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function createLab(){
 let version=1,broken=false,ttl=86400000,delay=0;
 const readers=new Map(),sessions=new Map();
 const register=()=>{const code=crypto.randomBytes(32).toString('hex');readers.set(hash(code),{id:crypto.randomUUID(),grants:new Map()});return code};
 function grant(code,book,{done=[],reopened=[],prepared=null,paused=null,historical=false,images=[]}={}){const r=readers.get(hash(code));if(!r)throw Error('identity');r.grants.set(book,{done,reopened,prepared,paused,historical,images})}
 const files={'/':'index.html','/app.js':'app.js','/manifest.json':'manifest.json','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js'};
 const server=http.createServer(async(req,res)=>{
 const reply=(status,body,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(body):body)};
 const auth=()=>{const token=(req.headers.authorization||'').replace(/^Bearer /,'');const s=sessions.get(token);return s&&s.expires>Date.now()&&s.version===version?s:null};
 if(req.method==='POST'&&req.url==='/session'){let body='';for await(const c of req){body+=c;if(body.length>4096)return reply(413,{error:'size'})}let code;try{code=JSON.parse(body).code}catch{return reply(400,{error:'body'})}const r=typeof code==='string'&&readers.get(hash(code));if(!r)return reply(401,{error:'identity'});const token=crypto.randomBytes(32).toString('hex'),s={reader:r,version,expires:Date.now()+3600000};sessions.set(token,s);return reply(200,{token,reader:r.id,version,expires:s.expires})}
 if(req.method==='POST'&&req.url==='/logout'){sessions.delete((req.headers.authorization||'').replace(/^Bearer /,''));return reply(200,{ok:true})}
 if(req.method!=='GET')return reply(405,{error:'method'});
 if(Object.hasOwn(files,req.url)){if(broken&&req.url==='/app.js')return reply(503,{error:'install'});let body=fs.readFileSync(path.join(__dirname,'public',files[req.url]),'utf8');if(req.url==='/sw.js')body=body.replace('__VERSION__',String(version));return reply(200,body,req.url==='/'?'text/html':req.url.endsWith('.js')?'text/javascript':'application/manifest+json')}
 const m=/^\/content\/(synthetic-[ab])\/([1-3])\/(music|narrative|image)$/.exec(req.url);if(!m)return reply(404,{error:'not found'});
 const s=auth();if(!s)return reply(401,{error:'session'});
 const [,book,num,kind]=m,n=Number(num),b=manifest.books.find(x=>x.id===book),g=s.reader.grants.get(book);
 if(!b?.units.some(u=>u.index===n)||!g)return reply(403,{error:'locked'});
 let prefix=0;while(g.done.includes(prefix+1)&&!g.reopened.includes(prefix+1))prefix++;
 const allowed=kind==='music'?(n<=prefix||n===prefix+1&&(n===g.prepared||n===g.paused)):kind==='narrative'?n<=prefix:n<=prefix&&g.images.includes(n);
 if(!allowed)return reply(403,{error:'locked'});
 const payload=kind==='music'?{playlistKey:book+':'+n,tracks:[{id:'fake-1',seconds:60,offsetMs:0},{id:'fake-2',seconds:90,offsetMs:60000}],markers:[{id:'cue-1',offsetMs:60000}]}:kind==='image'?{alt:'SYNTH_IMAGE_'+book+'_'+n,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="blue"/></svg>'}:{text:'SYNTH_PROTECTED_'+book+'_'+n};
 if(delay)await new Promise(r=>setTimeout(r,delay));
 if(auth()!==s)return reply(401,{error:'session'});
 return reply(200,{schema:1,reader:s.reader.id,version:s.version,book,unit:n,kind,expires:Date.now()+ttl,payload});
 });
 return {server,register,grant,configure:o=>{if(o.version!==undefined)version=o.version;if(o.broken!==undefined)broken=o.broken;if(o.ttl!==undefined)ttl=o.ttl;if(o.delay!==undefined)delay=o.delay}};
}
module.exports={createLab};
