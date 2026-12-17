/* ARQ01B3: laboratory policy. Reuses M02C/M02D3C; never routes legacy commands. */
(function(root){
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x));
const failure=code=>({ok:false,code});
function createWriter({lock,current,commit,inspect,registry,state,owner}){
 const key=n=>JSON.stringify([owner,state.activeBookSlug,n]);
 const run=async(scope,command,...args)=>{
  if(!["start","pause","resume","finish","reopen","cancel","switchBook","log"].includes(command))return failure("legacy-writer-blocked");
  try{return await lock(async()=>{
   if(!current()||scope&&!scope.current())return failure("local-stale");
   const journal=inspect(),n=state.active?.chapter??args[0],k=key(n);
   if(["finish","cancel","start","reopen","log"].includes(command)&&(journal.pending[k]||journal.conflicts[k]))return failure("reconciliation-required");
   if(["start","log"].includes(command)&&(state.done[n]||state.books[state.activeBookSlug]?.pendingReopens?.[n]||journal.reopened[k]))return failure("existing-record");
   if(["finish","cancel"].includes(command)&&state.books[state.activeBookSlug]?.pendingReopens?.[n]&&(!journal.reopened[k]||journal.receipts[k]?.action!=="reopen"))return failure("reopen-not-confirmed");
   const E=root.HSReadingEngine,B=root.HSBooks;
   const now=scope?Date.now():null;
   if(scope&&state.active&&now<Math.max(state.active.startedAt||0,state.active.resumedAt||0,state.active.pausedAt||0))return failure("clock-regression");
   commit(d=>{
    if(command==="switchBook")B.switchBook(d,args[0]);
    else if(command==="log"){E.start(d,registry,args[0],false,1000000);E.finish(d,1300000);d.done[args[0]].notes=String(args[1]??"synthetic").slice(0,200)}
    else if(command==="start")E.start(d,registry,args[0],false,now??1000000);
    else if(command==="reopen")E.reopen(d,args[0],1400000);
    else if(command==="pause")E.pause(d,now??1060000);
    else if(command==="resume")E.resume(d,now??1120000);
    else if(command==="finish")E.finish(d,now??1300000);
    else if(command==="cancel"){const reopened=d.books[d.activeBookSlug]?.pendingReopens?.[d.active?.chapter];E.cancel(d);if(reopened)d.done[n].cloudSynced=false}
   });
   return {ok:true};
  })}catch{return failure("writer-storage-or-state")}
 };
 return Object.freeze({run:(command,...args)=>run(null,command,...args),
  runScoped:(scope,command,...args)=>scope&&typeof scope.current==="function"&&["switchBook","start","pause","resume","finish"].includes(command)?run(scope,command,...args):Promise.resolve(failure("scope-required"))});
}
function migrateV1({raw,owner,validateV1,validateV2,approved,replace,read}){
 if(approved!==true||!/^synthetic-[ab]$/.test(owner))return failure("explicit-approval-required");
 try{
  const old=validateV1(raw,owner);
  if(old.protocol!==undefined)return failure("not-v1");
  const maps=["pending","receipts","reopened","conflicts","archive"];
  for(const m of maps)for(const k of Object.keys(old[m]||{}))if(JSON.parse(k)[0]!==owner)return failure("foreign-owner");
  // Legacy records lack operation receipts. Never fabricate an operationId or clear uncertainty.
  if(["pending","receipts","reopened"].some(m=>Object.keys(old[m]||{}).length))return {ok:false,code:"legacy-reconciliation-required",preserved:true};
  const next=validateV2({...clone(old),protocol:2},owner);
  if(read()!==raw)return failure("stale-migration");
  replace(JSON.stringify(next));return {ok:true};
 }catch{return failure("migration-blocked")}
}
root.HSArqLabPolicy=Object.freeze({createWriter,migrateV1});
})(typeof window!=="undefined"?window:globalThis);
