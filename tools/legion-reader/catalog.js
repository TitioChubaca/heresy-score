"use strict";
// Project only confirmed identifiers and lengths. No chapter descriptions, track names or draft data.
const assert=require("node:assert/strict");
function project(registry,rows){
 const catalog={},seen=new Set();
 for(const row of rows){
  const orderOnly=row.catalog==="ORDER_CONFIRMED";
  if(!orderOnly&&row.catalog!=="VERIFIED")continue;
  const unit=registry.unitById(row.book,row.unitId);
  assert(unit&&unit.index===row.sequenceIndex,"unit mismatch");
  const key=registry.playlistKey(row.book,unit.index);
  const match=/^spotify:playlist:([A-Za-z0-9]{22})$/.exec(row.spotifyPlaylistUri);
  assert(key&&match&&!catalog[key]&&!seen.has(match[1]),"invalid or ambiguous playlist");
  const {durations,tracksVerified,withOptionalTailMs,mainRuntimeMs}=row;
  // Issue 12 confirms order and count, with no per-recording durations.
  if(orderOnly){
   assert(row.editorial==="provisional"&&Number.isSafeInteger(tracksVerified)&&tracksVerified>0);
   assert(durations===undefined&&mainRuntimeMs===undefined&&withOptionalTailMs===undefined);
   catalog[key]={id:match[1],count:tracksVerified,provisional:true};
   seen.add(match[1]);
   continue;
  }
  assert(Array.isArray(durations)&&durations.length>0&&durations.length===tracksVerified);
  assert(durations.every(n=>Number.isSafeInteger(n)&&n>0));
  const total=durations.reduce((a,b)=>a+b,0);
  assert(total===withOptionalTailMs&&(mainRuntimeMs===total||mainRuntimeMs===total-durations.at(-1)&&mainRuntimeMs>0));
  catalog[key]={id:match[1],durations,mainRuntimeMs,total};
  seen.add(match[1]);
 }
 return catalog;
}
module.exports={project};
