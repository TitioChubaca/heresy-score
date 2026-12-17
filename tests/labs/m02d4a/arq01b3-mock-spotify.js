"use strict";
// The only musical effects here are in-memory fixture state. No Spotify API or credentials.
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
function create(){
 const accounts=new Map(),receipts=new Map();let effects=0,drop=false,delay=0,unavailable=false;
 const account=id=>{if(!accounts.has(id))accounts.set(id,{playlists:new Map(),playback:null});return accounts.get(id)};
 const result=(status,data)=>({status,data});
 function validate(id,operation,p,registry){
  if(!id||id.role==="hs_a_legacy"||!p||p.accountId!==(id.owner==="synthetic-a"?"MockA":"MockB")||!registry.unit(p.book,p.unit)||p.deviceId!=="MockDevice"||!/^([a-f0-9]{32})$/.test(p.commandId))return false;
  const extra={createPlaylist:["name"],replaceItems:["playlistId","uris"],renamePlaylist:["playlistId","name"],play:["playlistId","positionMs"],pause:[],next:[],previous:[]}[operation];
  if(!extra||!Object.keys(p).every(k=>["accountId","book","unit","deviceId","commandId",...extra].includes(k)))return false;
  if(extra.includes("name")&&(typeof p.name!=="string"||!p.name.startsWith("Synthetic ")||p.name.length>100))return false;
  if(extra.includes("playlistId")&&!/^MockPlaylist[A-Za-z0-9]+$/.test(p.playlistId))return false;
  if(operation==="replaceItems"&&(!Array.isArray(p.uris)||p.uris.length<1||p.uris.length>10||!p.uris.every(x=>/^spotify:track:Mock[A-Za-z0-9]+$/.test(x))))return false;
  if(operation==="play"&&(!Number.isSafeInteger(p.positionMs)||p.positionMs<0))return false;
  return true
 }
 async function execute({id,operation,p,registry,authorized}){
  if(!validate(id,operation,p,registry))return result(403,{});
  const key=id.owner+":"+p.commandId,prior=receipts.get(key),intent=stable([operation,p]);
  if(prior)return prior.intent===intent?result(200,prior.data):result(409,{});
  if(!await authorized())return result(403,{});
  if(unavailable){unavailable=false;return result(503,{})}
  const a=account(id.owner),unit=registry.playlistKey(p.book,p.unit),playlist=()=>a.playlists.get(unit);
  let data={};
  if(operation==="createPlaylist"){
   if(playlist())data={id:playlist().id};
   else{const x={id:"MockPlaylist"+(id.owner==="synthetic-a"?"A":"B")+p.book.replaceAll("-","")+p.unit,name:p.name,uris:[]};a.playlists.set(unit,x);data={id:x.id};effects++}
  }else if(operation==="renamePlaylist"||operation==="replaceItems"||operation==="play"){
   const x=playlist();if(!x||x.id!==p.playlistId)return result(403,{});
   if(operation==="renamePlaylist")x.name=p.name;
   if(operation==="replaceItems")x.uris=p.uris.slice();
   if(operation==="play"){if(!x.uris.length)return result(409,{});a.playback={unit,id:x.id,playing:true,positionMs:p.positionMs,index:0}}
   effects++;
  }else{
   if(a.playback?.unit!==unit)return result(403,{});
   if(operation==="pause")a.playback.playing=false;
   else if(operation==="next")a.playback.index++;
   else if(operation==="previous")a.playback.index=Math.max(0,a.playback.index-1);
   effects++;
  }
  receipts.set(key,{intent,data});
  if(drop){drop=false;return {...result(200,data),drop:true}}
  const ms=delay;delay=0;if(ms)await new Promise(r=>setTimeout(r,ms));
  return result(200,data)
 }
 function observe({id,operation,p,registry}){if(!validate(id,operation,p,registry))return result(403,{});const x=receipts.get(id.owner+":"+p.commandId);return x&&x.intent===stable([operation,p])?result(200,{state:"confirmed",data:x.data}):result(200,{state:"unknown"})}
 return {execute,observe,configure(d){if(d.dropMusic===true)drop=true;if(d.delayMusic===3000)delay=3000;if(d.failMusic===true)unavailable=true},stats:()=>({effects,receipts:receipts.size})};
}
module.exports={create};
