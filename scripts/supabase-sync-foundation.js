/* Simulation-only synchronization foundation. No fetch, credentials or schema changes. */
(function(root){
"use strict";
const copy=x=>JSON.parse(JSON.stringify(x));
const fail=(code,extra={})=>({ok:false,code,...extra});
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const content=r=>{const x=copy(r);delete x.cloudSynced;delete x.cloudSyncedAt;return x};
const same=(a,b)=>stable(content(a))===stable(content(b));
const fields=["minutes","length","intensity","opening","peak","notes","startedAt","finishedAt","trackFeedback","musicTelemetry","sceneMarkers","feedbackIssues"];
function project(row){
 const p=row.payload||{},r={};
 for(const k of fields)if(Object.hasOwn(p,k))r[k]=copy(p[k]);
 for(const k of ["minutes","length","intensity","opening","peak","notes"])if(!Object.hasOwn(r,k)&&row[k]!=null)r[k]=copy(row[k]);
 if(!r.startedAt&&row.started_at)r.startedAt=row.started_at;
 if(!r.finishedAt&&row.finished_at)r.finishedAt=row.finished_at;
 return r;
}
function create({transport,state,registry,persistence,commit,owner,timeoutMs,clock=Date.now}){
 const capture=()=>["book","session","cloud"].map(k=>persistence.capture(state,k));
 const current=t=>t.every(x=>persistence.current(state,x));
 const adapter=root.HSIntegrationContracts.createSupabase({transport,capture,current,timeoutMs,clock});
 let epoch=0,sequence=0,connected=true;
 const pending=new Set(),uncertain=new Map();
 const context=()=>({epoch,tokens:capture(),book:state.activeBookSlug,owner:owner()});
 const valid=c=>connected&&epoch===c.epoch&&current(c.tokens)&&c.owner===owner();
 const allowed=(book,n)=>!!registry.unit(book,n);
 const key=(c,n)=>JSON.stringify([c.owner,c.book,n]);
 const blocked=(d,c,n)=>d.active?.chapter===n||!!d.books[c.book]?.pendingReopens?.[n];
 function eligible(c,n){return allowed(c.book,n)&&!blocked(state,c,n)&&!!state.done[n]}
 function rowMatches(c,r){return r&&r.owner_hash===c.owner&&r.book_slug===c.book&&allowed(c.book,r.chapter)}
 function disconnect(){connected=false;epoch++;adapter.disconnect()}
 function reconnect(){connected=true;epoch++;adapter.reconnect()}
 async function pull(){
  if(!connected)return fail("disconnected");
  const c=context(),seq=++sequence;
  if(!c.owner)return fail("invalid-owner");
  const result=await adapter.execute("pullLogs",{owner_hash:c.owner,book_slug:c.book},"pull:"+seq);
  if(!valid(c)||seq!==sequence)return fail("stale");
  if(!result.ok)return result;
  if(!Array.isArray(result.data))return fail("invalid-response");
  const conflicts=[];let added=0;
  try{commit(d=>{
   for(const r of result.data){
    if(!rowMatches(c,r)||blocked(d,c,r.chapter))continue;
    const incoming=project(r),local=d.done[r.chapter];
    if(local){if(!same(local,incoming))conflicts.push(r.chapter);continue}
    d.done[r.chapter]={...incoming,cloudSynced:true,cloudSyncedAt:r.updated_at||null};added++;
   }
  })}catch{return fail("storage-failed")}
  return {ok:true,added,conflicts:[...new Set(conflicts)]};
 }
 async function push(chapter,expectedRevision){
  if(!connected)return fail("disconnected");
  const c=context(),k=key(c,chapter);
  if(!c.owner||!eligible(c,chapter))return fail("invalid-record");
  if(expectedRevision!==null&&typeof expectedRevision!=="string")return fail("revision-required");
  if(pending.has(k))return fail("duplicate");
  if(uncertain.has(k))return fail("verification-required",{outcomeUnknown:true});
  const record=copy(state.done[chapter]),snapshot=content(record);
  pending.add(k);
  try{
   const result=await adapter.execute("pushLog",{owner_hash:c.owner,book_slug:c.book,chapter,payload:snapshot,expectedRevision},k);
   if(!valid(c)||result.outcomeUnknown){uncertain.set(k,snapshot);return fail(result.code||"stale",{outcomeUnknown:true})}
   if(!result.ok)return result.status===409?fail("conflict",{status:409}):result;
   const r=result.data;
   if(!rowMatches(c,r)||r.chapter!==chapter||!same(snapshot,project(r))||typeof r.revision!=="string"){
    uncertain.set(k,snapshot);return fail("verification-required",{outcomeUnknown:true});
   }
   if(!eligible(c,chapter)||!same(record,state.done[chapter]))return fail("local-changed",{remoteConfirmed:true});
   try{commit(d=>{d.done[chapter].cloudSynced=true;d.done[chapter].cloudSyncedAt=r.updated_at||new Date(clock()).toISOString()})}
   catch{uncertain.set(k,snapshot);return fail("storage-failed",{remoteConfirmed:true})}
   return {ok:true,remoteConfirmed:true,revision:r.revision};
  }finally{pending.delete(k)}
 }
 async function verify(chapter){
  if(!connected)return fail("disconnected");
  const c=context(),k=key(c,chapter),snapshot=uncertain.get(k);
  if(!snapshot)return fail("nothing-to-verify");
  if(pending.has(k))return fail("duplicate");
  pending.add(k);
  try{
   const result=await adapter.execute("pullLogs",{owner_hash:c.owner,book_slug:c.book,chapter},"verify:"+k);
   if(!valid(c))return fail("stale",{outcomeUnknown:true});
   if(!result.ok)return result;
   const r=Array.isArray(result.data)&&result.data.find(x=>rowMatches(c,x)&&x.chapter===chapter&&same(snapshot,project(x))&&typeof x.revision==="string");
   if(!r)return fail("confirmation-required",{outcomeUnknown:true});
   if(eligible(c,chapter)&&same(snapshot,state.done[chapter])){
    try{commit(d=>{d.done[chapter].cloudSynced=true;d.done[chapter].cloudSyncedAt=r.updated_at||new Date(clock()).toISOString()})}catch{return fail("storage-failed",{remoteConfirmed:true})}
   }
   uncertain.delete(k);return {ok:true,remoteConfirmed:true,revision:r.revision};
  }finally{pending.delete(k)}
 }
 async function probe(){if(!connected)return fail("disconnected");const c=context();if(!c.owner)return fail("invalid-owner");const r=await adapter.execute("probe",{owner_hash:c.owner},"probe");return valid(c)?r:fail("stale")}
 return Object.freeze({probe,pull,push,verify,disconnect,reconnect});
}
root.HSSupabaseSync=Object.freeze({create});
})(typeof window!=="undefined"?window:globalThis);
