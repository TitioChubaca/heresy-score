'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const manifest=require('./public/manifest.json');
const version=1;
const privateData=new Map();
for(const b of manifest.books)for(const u of b.units)privateData.set(b.id+':'+u.index,{
 music:{playlistKey:u.playlistKey,tracks:[{id:'fake-track-1',seconds:60,entryMs:0},{id:'fake-track-2',seconds:90,entryMs:60000}],markers:[{id:'cue-1',offsetMs:60000}]},
 narrative:{text:'SYNTH_PROTECTED_'+b.id+'_'+u.index},
 image:{data:'SYNTH_IMAGE_'+b.id+'_'+u.index}
});
function createLab(clock=Date.now){
 const readers=new Map(),sessions=new Map();
 const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
 const register=()=>{const code=crypto.randomBytes(32).toString('hex'),id=crypto.randomUUID();readers.set(hash(code),{id,books:new Map(),epoch:0});return code};
 function exchange(code){const reader=readers.get(hash(code));if(!reader)return null;const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{reader,expires:clock()+3600000,epoch:reader.epoch});return token}
 // Test harness only; no HTTP grant or registration endpoint.
 function grant(code,book,completed,prepared,images=[]){const r=readers.get(hash(code));const b=manifest.books.find(x=>x.id===book);if(!r||!b)throw Error('unknown scope');const valid=n=>Number.isInteger(n)&&n>=1&&n<=b.units.length;if(!completed.every(valid)||!images.every(valid)||!(prepared===null||valid(prepared)))throw Error('invalid grant');r.books.set(book,{completed:new Set(completed),prepared,images:new Set(images)});}
 const logout=token=>sessions.delete(token);
 const staticFiles={'/':'index.html','/app.js':'app.js','/manifest.json':'manifest.json','/precache.json':'precache.json'};
 const server=http.createServer((req,res)=>{
 const reply=(status,value,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(value):value)};
 if(req.method!=='GET')return reply(405,{error:'method'});
 if(Object.hasOwn(staticFiles,req.url)){const file=staticFiles[req.url];return reply(200,file.endsWith('.json')?JSON.parse(fs.readFileSync(path.join(__dirname,'public',file),'utf8')):fs.readFileSync(path.join(__dirname,'public',file)),file.endsWith('.json')?'application/json':file.endsWith('.js')?'text/javascript':'text/html')}
 const m=/^\/content\/(fiction-[ab])\/([1-3])\/(music|narrative|image)$/.exec(req.url);
 if(!m)return reply(404,{error:'not found'});
 const session=sessions.get((req.headers.authorization||'').replace(/^Bearer /,''));
 if(!session||session.expires<=clock()||session.epoch!==session.reader.epoch)return reply(401,{error:'unauthorized'});
 const [,book,num,type]=m,n=Number(num),g=session.reader.books.get(book),payload=privateData.get(book+':'+n);
 if(!payload||!g)return reply(403,{error:'locked'});
 let prefix=0;while(g.completed.has(prefix+1))prefix++;
 const allowed=type==='music'?(n<=prefix||n===g.prepared&&n===prefix+1):type==='narrative'?n<=prefix:n<=prefix&&g.images.has(n);
 if(!allowed)return reply(403,{error:'locked'});
 return reply(200,{reader:session.reader.id,version,book,unit:n,type,expires:clock()+86400000,payload:payload[type]});
 });
 return {server,register,exchange,grant,logout};
}
module.exports={createLab};
