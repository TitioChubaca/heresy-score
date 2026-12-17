/* C2: conservative occupied-profile recovery and command boundary. */
(function(root){
"use strict";
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>stable(a)===stable(b);
function preview(current,incoming){
 if(current.owner!==incoming.owner||current.version!==2||incoming.version!==2)throw Error("scope");
 // No merging journal histories or inventing receipts. Review only; active generation remains unchanged.
 const changes=[];
 for(const [slug,b] of Object.entries(incoming.reading.books)){
  const a=current.reading.books[slug];
  for(const n of new Set([...Object.keys(a.done),...Object.keys(b.done)])){
   if(!same(a.done[n],b.done[n]))changes.push({book:slug,unit:Number(n),kind:!a.done[n]?"incoming-only":!b.done[n]?"current-only":"divergent"});
  }
  if(!same(a.active,b.active)||!same(a.pendingReopens,b.pendingReopens)||!same(a.rating,b.rating))changes.push({book:slug,kind:"metadata-or-session"});
 }
 return {changes,journalDifferent:!same(current.journal,incoming.journal),musicDifferent:!same(current.music,incoming.music),identical:same(current,incoming)};
}
function stageRecovery(current,incoming,storage,owner){
 const summary=preview(current,incoming);
 // Keep both validated copies; never activate an old archive or replace an existing review.
 const key="arq-c2-recovery-"+owner;
 if(storage.getItem(key)!==null)throw Error("review already exists");
 storage.setItem(key,JSON.stringify({version:1,owner,current,incoming}));
 return {ok:true,code:"review-staged-no-activation",summary};
}
function gate({current,reading,sync}){
 const reads=new Set(["start","pause","resume","finish","cancel","reopen","switchBook","log"]);
 return async(command,...args)=>{
  if(!reads.has(command)&&!["push","verify","pull"].includes(command))return {ok:false,code:"legacy-writer-blocked"};
  if(!current())return {ok:false,code:"writer-unavailable"};
  if(reads.has(command))return reading(command,...args);
  return sync(command,...args);
 };
}
root.HSArqCutover=Object.freeze({preview,stageRecovery,gate});
})(typeof window!=="undefined"?window:globalThis);
