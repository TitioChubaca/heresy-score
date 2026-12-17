/* M02D3C: isolated composition of transport, strict projection and durable recovery.
   All cooperating callers must share the same exclusive lock and journal. */
(function(root){
"use strict";
const copy=x=>JSON.parse(JSON.stringify(x)),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const fail=(code,extra={})=>({ok:false,code,...extra});
const stable=x=>JSON.stringify(x,(_,v)=>obj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>stable(a)===stable(b);
const revision=x=>typeof x==="string"&&x.length>0&&x.length<=256;
const ownerId=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
const key=(o,b,n)=>JSON.stringify([o,b,n]);
function create({storage,storageKey,lock,transport,state,registry,persistence,commit,isLocalCurrent,owner,timeoutMs=10000,clock=Date.now,maxBytes=500000,protocol=1,newOperationId}){
 const V=root.HSSyncRecovery,base=V.journal(storage,storageKey),boundOwner=owner();
 if(protocol!==1&&protocol!==2)throw Error("Unknown sync protocol");
 const strict=protocol===2;
 if(strict&&typeof newOperationId!=="function")throw Error("Operation ID required");
 const rev=x=>strict?typeof x==="string"&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n:revision(x);
 const opId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const exact=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
 let epoch=0,seq=0,connected=true,requestId=0;
 const capture=()=>["book","session","cloud"].map(k=>persistence.capture(state,k));
 const current=t=>t.every(x=>persistence.current(state,x));
 const ctx=()=>({epoch,owner:owner(),book:state.activeBookSlug,tokens:capture()});
 const valid=c=>connected&&epoch===c.epoch&&owner()===c.owner&&c.owner===boundOwner&&ownerId(c.owner)&&current(c.tokens);
 const id=(c,n)=>key(c.owner,c.book,n);
 const eligible=(c,n)=>valid(c)&&!!registry.unit(c.book,n);
 const blocked=(c,n)=>state.active?.chapter===n||!!state.books[c.book]?.pendingReopens?.[n];
 const adapter=root.HSIntegrationContracts.createSupabase({transport,capture,current,timeoutMs,clock});
 function parseKey(k){const a=JSON.parse(k);if(!Array.isArray(a)||a.length!==3||!ownerId(a[0])||!registry.unit(a[1],a[2])||key(...a)!==k)throw Error("Invalid journal key");return a}
 function projectRow(x,o,b){
  const r=V.row(x,o,b,registry);
  if(strict){if(!rev(r.revision)||typeof x.tombstone!=="boolean")throw Error("Invalid v2 row");if(r.tombstone)r.payload=V.record(x.payload)}
  return r;
 }
 function safeRow(x,a){if(!obj(x)||x.chapter!==a[2])throw Error("Invalid journal row");return projectRow(x,a[0],a[1])}
 function load(){
  const raw=storage.getItem(storageKey);if(raw!==null&&raw.length*2>maxBytes)throw Error("Journal quota");
  const j=base.load();if(!exact(j,["version","protocol","pending","conflicts","reopened","receipts","archive"]))throw Error("Unknown journal field");
  if(!obj(j.receipts??{})||!obj(j.archive??{}))throw Error("Invalid journal maps");
  j.receipts??={};j.archive??={};
  const maps=["pending","conflicts","reopened","receipts","archive"];
  if(strict){if(j.protocol!==2&&(j.protocol!==undefined||maps.some(m=>Object.keys(j[m]).length)))throw Error("Explicit journal migration required");j.protocol=2}
  else if(j.protocol!==undefined)throw Error("Incompatible journal protocol");
  for(const m of maps)for(const [k,v] of Object.entries(j[m])){
   const a=parseKey(k);if(strict&&a[0]!==boundOwner)throw Error("Foreign journal owner");
   if(m==="pending"){
    if(strict){if(!exact(v,["payload","expectedRevision","operationId","action"])||!opId(v.operationId)||!["save","reopen","complete"].includes(v.action)||!(v.expectedRevision===null||rev(v.expectedRevision))||!same(v.payload,V.record(v.payload)))throw Error("Invalid v2 pending")}
    else if(!exact(v,["payload","expectedRevision"])||!(v.expectedRevision===null||revision(v.expectedRevision))||!same(v.payload,V.record(v.payload)))throw Error("Invalid pending")
   }
   if(m==="reopened"){if(!exact(v,["revision"])||!(v.revision===null||rev(v.revision)))throw Error("Invalid reopen")}
   if(m==="receipts"){if(!exact(v,strict?["revision","payload","operationId","action","expectedRevision"]:["revision","payload"])||!rev(v.revision)||!same(v.payload,V.record(v.payload))||strict&&(!opId(v.operationId)||!["save","reopen","complete"].includes(v.action)||!(v.expectedRevision===null||rev(v.expectedRevision))||BigInt(v.revision)!==(v.expectedRevision===null?1n:BigInt(v.expectedRevision)+1n)))throw Error("Invalid receipt")}
   const check=x=>{if(!exact(x,["reason","local","remote"])||typeof x.reason!=="string"||(x.local!==null&&!same(x.local,V.record(x.local)))||!same(x.remote,safeRow(x.remote,a)))throw Error("Invalid conflict")};
   if(m==="conflicts")check(v);
   if(m==="archive"){if(!Array.isArray(v)||v.length>100)throw Error("Invalid archive");v.forEach(check)}
  }
  return j;
 }
 function edit(fn){const j=load();fn(j);const raw=JSON.stringify(j);if(raw.length*2>maxBytes)throw Error("Journal quota");storage.setItem(storageKey,raw)}
 async function exclusive(c,fn){if(typeof lock!=="function")return fail("lock-unavailable");try{return await lock("hs-sync:"+storageKey,()=>valid(c)?fn():fail("stale"))}catch{return fail("storage-or-lock-failed")}}
 function remember(j,k,v){const old=j.conflicts[k];if(old&&!same(old,v)){const a=j.archive[k]??=[];if(!a.some(x=>same(x,old)))a.push(old);if(a.length>100)throw Error("Conflict archive full")}j.conflicts[k]=v}
 function localRecord(n){return state.done[n]?V.record(state.done[n]):null}
 function actionRecord(c,n,action){const x=action==="reopen"?state.books[c.book]?.pendingReopens?.[n]?.record:state.done[n];return x?V.record(x):null}
 function wire(c,n,p){return {owner_hash:c.owner,book_slug:c.book,chapter:n,expectedRevision:p.expectedRevision,operationId:p.operationId,action:p.action,payload:p.action==="reopen"?{}:p.payload}}
 function receipt(c,n,p,r){
  if(!obj(r)||r.status!=="confirmed"||r.operationId!==p.operationId||!obj(r.intent)||!obj(r.row))return null;
  const expected={book:c.book,chapter:n,expected:p.expectedRevision,action:p.action,payload:p.action==="reopen"?{}:p.payload};
  if(!same(r.intent,expected)||!rev(r.row.revision)||r.row.owner_hash!==c.owner||r.row.book_slug!==c.book||r.row.chapter!==n||r.row.tombstone!==(p.action==="reopen"))return null;
  if(BigInt(r.row.revision)!==(p.expectedRevision===null?1n:BigInt(p.expectedRevision)+1n)||!same(r.row.payload,p.payload))return null;
  try{V.row(r.row,c.owner,c.book,registry)}catch{return null}
  return r.row;
 }
 async function request(c,op,p){if(!valid(c))return fail("stale");const r=await adapter.execute(op,p,"request:"+ ++requestId);return valid(c)?r:fail("stale",{outcomeUnknown:op==="pushLog"})}
 function disconnect(){connected=false;epoch++;adapter.disconnect()}
 function reconnect(){connected=true;epoch++;adapter.reconnect()}
 function cancel(){epoch++;adapter.disconnect();adapter.reconnect()}
 // Store receipt FIRST, then mark the unchanged local record, then clear pending.
 // A crash at either boundary can be repaired from the receipt; never replay.
 function confirm(c,n,remote,payload){
  const k=id(c,n);
  edit(j=>{const p=j.pending[k];j.receipts[k]={revision:remote.revision,payload:copy(payload),...(strict?{operationId:p.operationId,action:p.action,expectedRevision:p.expectedRevision}:{})}});
  return finishReceipt(c,n);
 }
 function finishReceipt(c,n){
  const k=id(c,n),j=load(),r=j.receipts[k],p=j.pending[k];
  if(!r||!p||!same(r.payload,p.payload)||strict&&(r.operationId!==p.operationId||r.action!==p.action||r.expectedRevision!==p.expectedRevision))return fail("nothing-to-recover");
  if(strict&&p.action==="reopen"){
   if(!eligible(c,n)||!isLocalCurrent()||!same(actionRecord(c,n,"reopen"),p.payload))return fail("local-changed",{remoteConfirmed:true});
   try{edit(d=>{d.reopened[k]={revision:r.revision};delete d.pending[k]})}catch{return fail("journal-finalize-failed",{remoteConfirmed:true})}
   return {ok:true,remoteConfirmed:true,revision:r.revision};
  }
  if(!eligible(c,n)||blocked(c,n)||!same(localRecord(n),r.payload))return fail("local-changed",{remoteConfirmed:true,revision:r.revision});
  try{commit(d=>{if(!d.done[n]||!same(V.record(d.done[n]),r.payload)||d.active?.chapter===n||d.books[c.book]?.pendingReopens?.[n])throw Error("Local changed");d.done[n].cloudSynced=true;d.done[n].cloudSyncedAt=new Date(clock()).toISOString()})}
  catch{return fail("local-commit-failed",{remoteConfirmed:true})}
  try{edit(d=>{delete d.pending[k];if(strict&&p.action==="complete")delete d.reopened[k]})}catch{return fail("journal-finalize-failed",{remoteConfirmed:true})}
  return {ok:true,remoteConfirmed:true,revision:r.revision};
 }
 async function push(n,expectedRevision,action="save"){
  const c=ctx();if(!eligible(c,n))return fail("invalid-context");
  if(expectedRevision!==null&&!rev(expectedRevision))return fail("revision-required");
  return exclusive(c,async()=>{
   const k=id(c,n),j=load();if(j.pending[k])return fail("verification-required",{outcomeUnknown:true});
   if(j.conflicts[k]||(!strict&&(j.reopened[k]||blocked(c,n)))||(strict&&(!["save","reopen","complete"].includes(action)||action==="save"&&(j.reopened[k]||blocked(c,n))||action==="reopen"&&(j.reopened[k]||!state.books[c.book]?.pendingReopens?.[n]||expectedRevision===null)||action==="complete"&&(!j.reopened[k]||blocked(c,n)||j.reopened[k].revision!==expectedRevision))))return fail("conflict-review-required");
   if(typeof isLocalCurrent!=="function"||!isLocalCurrent())return fail("local-stale");
   const payload=strict?actionRecord(c,n,action):localRecord(n);if(!payload)return fail("invalid-record");
   // A receipt is a known base; do not permit the caller to silently use another.
   if(j.receipts[k]&&j.receipts[k].revision!==expectedRevision)return fail("revision-mismatch");
   const p={payload,expectedRevision,...(strict?{operationId:newOperationId(),action}:{})};
   if(strict&&!opId(p.operationId))return fail("invalid-operation-id");
   edit(d=>{delete d.receipts[k];d.pending[k]=p});
   const r=await request(c,"pushLog",strict?wire(c,n,p):{owner_hash:c.owner,book_slug:c.book,chapter:n,payload,expectedRevision});
   if(!valid(c))return fail("stale",{outcomeUnknown:true});
   // A 409 is a rejection of this conditional write; preserve both versions via readback.
   if(r.status===409){
    const observed=await request(c,"pullLogs",{owner_hash:c.owner,book_slug:c.book,chapter:n});
    if(!valid(c)||!observed.ok)return fail("conflict-unverified",{pending:true});
    let remote;try{remote=projectRow(observed.data?.row,c.owner,c.book)}catch{return fail("conflict-unverified",{pending:true})}
    if(remote.chapter!==n||!rev(remote.revision))return fail("conflict-unverified",{pending:true});
    edit(d=>{remember(d,k,{local:payload,remote,reason:"revision-conflict"});if(remote.tombstone)d.reopened[k]={revision:remote.revision};if(!strict)delete d.pending[k]});return fail("conflict",{status:409});
   }
   // Keep pending even for known HTTP errors: explicit readback/review, not blind replay.
   if(!r.ok)return {...r,outcomeUnknown:r.outcomeUnknown===true,pending:true};
   if(strict){const remote=receipt(c,n,p,r.data);if(!remote)return fail("verification-required",{outcomeUnknown:true});try{return confirm(c,n,remote,payload)}catch{return fail("journal-receipt-failed",{remoteConfirmed:true})}}
   let remote;try{remote=V.row(r.data?.row,c.owner,c.book,registry)}catch{return fail("verification-required",{outcomeUnknown:true})}
   if(remote.chapter!==n||!revision(remote.revision))return fail("verification-required",{outcomeUnknown:true});
   if(r.data?.conflict===true){
    edit(d=>{remember(d,k,{local:payload,remote,reason:"revision-conflict"});if(remote.tombstone)d.reopened[k]={revision:remote.revision};delete d.pending[k]});return fail("conflict");
   }
   if(remote.tombstone||!same(remote.payload,payload))return fail("verification-required",{outcomeUnknown:true});
   try{return confirm(c,n,remote,payload)}catch{return fail("journal-receipt-failed",{remoteConfirmed:true})}
  })
 }
 async function verify(n){
  const c=ctx();if(!eligible(c,n))return fail("invalid-context");
  return exclusive(c,async()=>{
   const k=id(c,n),j=load(),p=j.pending[k];if(!p)return fail("nothing-to-verify");
   if(j.receipts[k])return finishReceipt(c,n);
   const r=await request(c,"pullLogs",{owner_hash:c.owner,book_slug:c.book,chapter:n,...(strict?{operationId:p.operationId}:{})});
   if(!r.ok)return r;
   if(strict){const remote=receipt(c,n,p,r.data);if(!remote)return fail("confirmation-required",{outcomeUnknown:true});return confirm(c,n,remote,p.payload)}
   let remote;try{remote=V.row(r.data?.row,c.owner,c.book,registry)}catch{return fail("verification-required",{outcomeUnknown:true})}
   if(remote.chapter!==n||!revision(remote.revision)||remote.tombstone||!same(remote.payload,p.payload))return fail("confirmation-required",{outcomeUnknown:true});
   return confirm(c,n,remote,p.payload);
  })
 }
 async function pull(){
  const c=ctx(),attempt=++seq;if(!valid(c))return fail("invalid-context");
  return exclusive(c,async()=>{
   const rows=[],seen=new Set(),cursors=new Set();let cursor=null,snapshot=null;
   for(let i=0;i<100;i++){
    const r=await request(c,"pullLogs",{owner_hash:c.owner,book_slug:c.book,cursor,snapshot});
    if(!valid(c)||attempt!==seq)return fail("stale");
    if(!r.ok)return r;const page=r.data;
    if(!Array.isArray(page?.rows)||!revision(page.snapshot)||snapshot!==null&&snapshot!==page.snapshot)return fail("snapshot-changed");
    snapshot=page.snapshot;
    for(const raw of page.rows){let row;try{row=projectRow(raw,c.owner,c.book)}catch{return fail("invalid-row")};if(seen.has(row.chapter))return fail("duplicate-row");seen.add(row.chapter);rows.push(row)}
    if(page.next==null)break;
    if(!revision(page.next)||cursors.has(page.next)||i===99)return fail("invalid-cursor");
    cursors.add(page.next);cursor=page.next;
   }
   if(!valid(c)||attempt!==seq)return fail("stale");
   if(typeof isLocalCurrent!=="function"||!isLocalCurrent())return fail("local-stale");
   const missing=[],conflicts=[];const j=load();
   for(const remote of rows){const n=remote.chapter,k=id(c,n),local=localRecord(n);
    if(remote.tombstone||j.reopened[k]||j.pending[k]||blocked(c,n)||j.conflicts[k]||local&&!same(local,remote.payload))conflicts.push({k,local,remote,reason:remote.tombstone?"remote-reopened":"review-required"});
    else if(!local)missing.push(remote);
   }
   edit(d=>{for(const {k,...v} of conflicts){remember(d,k,v);if(v.remote.tombstone)d.reopened[k]={revision:v.remote.revision}}});
   try{if(missing.length)commit(d=>{for(const r of missing){if(d.done[r.chapter]||d.active?.chapter===r.chapter||d.books[c.book]?.pendingReopens?.[r.chapter])throw Error("Local changed");d.done[r.chapter]={...r.payload,cloudSynced:true}}})}
   catch{return fail("local-commit-failed",{conflicts:conflicts.length})}
   return {ok:true,added:missing.length,conflicts:conflicts.length};
  })
 }
 async function reopen(n,rev=null){const c=ctx();if(strict||!eligible(c,n)||!(rev===null||revision(rev)))return fail("invalid-unit");return exclusive(c,()=>{edit(j=>{j.reopened[id(c,n)]={revision:rev}});return {ok:true}})}
 async function review(n){const c=ctx();if(!eligible(c,n))return null;return exclusive(c,()=>{const j=load(),k=id(c,n);return copy({current:j.conflicts[k]??null,previous:j.archive[k]??[],pending:!!j.pending[k]})})}
 return Object.freeze({push,verify,pull,reopen,review,disconnect,reconnect,cancel,inspectJournal:()=>copy(load())});
}
root.HSConsolidatedSync=Object.freeze({create});
})(typeof window!=="undefined"?window:globalThis);
