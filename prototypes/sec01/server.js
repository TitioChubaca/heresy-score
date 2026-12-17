'use strict';
// Synthetic proof only: no production imports, storage, credentials or editorial assets.
const http=require('node:http'),crypto=require('node:crypto');
const catalog=Object.freeze({id:'fiction',title:'Synthetic atlas',unitCount:3});
const content=Object.freeze({
 1:{summary:'SYNTH_UNIT_1',tracks:[{id:'synthetic-track-1',seconds:60}]},
 2:{summary:'SYNTH_LOCKED_UNIT_2',tracks:[{id:'synthetic-track-2',seconds:90}]},
 3:{summary:'SYNTH_LOCKED_UNIT_3',tracks:[{id:'synthetic-track-3',seconds:120}]}
});
function createLab(){
 const sessions=new Map();
 function session(){const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{clearance:1});return token}
 // Trusted test harness only. No HTTP route accepts or changes clearance.
 function grant(token,clearance){if(!sessions.has(token)||!Number.isInteger(clearance)||clearance<0||clearance>3)throw Error('invalid grant');sessions.get(token).clearance=clearance}
 const server=http.createServer((req,res)=>{
  const reply=(status,body,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(body):body)};
  if(req.method!=='GET')return reply(405,{error:'method'});
  if(req.url==='/catalog')return reply(200,catalog);
  const m=/^\/units\/([1-3])$/.exec(req.url);
  if(!m)return reply(404,{error:'not found'});
  const token=(req.headers.authorization||'').replace(/^Bearer /,'');
  const s=sessions.get(token);
  if(!s)return reply(401,{error:'unauthorized'});
  const n=Number(m[1]);
  if(n>s.clearance)return reply(403,{error:'locked'});
  return reply(200,{id:catalog.id,unit:n,...content[n]});
 });
 return {server,session,grant,revoke:token=>sessions.delete(token)};
}
module.exports={createLab};
