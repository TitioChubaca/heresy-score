/* Simulation-only durable journal and conservative remote projection. */
(function(root){
"use strict";
const copy=x=>JSON.parse(JSON.stringify(x));
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const text=x=>typeof x==="string"&&x.length<=20000;
const number=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0;
const date=x=>text(x)&&Number.isFinite(Date.parse(x));
const scalar={minutes:number,scorePlannedMinutes:number,readingType:text,notes:text,length:text,intensity:text,opening:text,peak:text,ending:text,ambience:text,transitions:text,startedAt:date,finishedAt:date};
const track={uri:text,title:text,artist:text,verdict:text,elapsedMs:number,markedAt:date};
const marker={kind:text,type:text,elapsedMs:number,markedAt:date,atMs:number,createdAt:date,at:date,track:x=>{try{object(x,{uri:text,title:text,artist:text});return true}catch{return false}}};
const progress={uri:text,positionMs:number,capturedAt:number,playlistId:text};
const telemetry={source:text,readDurationMs:number,auditedScoreDurationMs:number,estimatedUnusedMs:number,estimatedRemainingTracks:number,lastObservedTrack:text,sceneAccuracyVerified:x=>typeof x==="boolean"};
function object(x,schema){
 if(!plain(x))throw Error("Invalid object");
 const r={};for(const [k,v] of Object.entries(x)){if(!Object.hasOwn(schema,k))throw Error("Unknown field");if(v!==null&&!schema[k](v))throw Error("Invalid field");r[k]=v}
 return r;
}
function array(x,fn){if(!Array.isArray(x)||x.length>1000)throw Error("Invalid array");return x.map(fn)}
function record(x){
 if(!plain(x))throw Error("Invalid record");
 const r={};
 for(const [k,v] of Object.entries(x)){
  if(Object.hasOwn(scalar,k)){if(v!==null&&!scalar[k](v))throw Error("Invalid scalar");r[k]=v}
  else if(k==="trackFeedback")r[k]=array(v,t=>object(t,track));
  else if(k==="sceneMarkers")r[k]=array(v,t=>object(t,marker));
  else if(k==="feedbackIssues")r[k]=array(v,t=>{if(!text(t))throw Error("Invalid issue");return t});
  else if(k==="musicTelemetry"){
   if(!plain(v))throw Error("Invalid telemetry");
   const {lastSpotifyProgress,...rest}=v;r[k]=object(rest,telemetry);
   if(Object.hasOwn(v,"lastSpotifyProgress"))r[k].lastSpotifyProgress=lastSpotifyProgress===null?null:object(lastSpotifyProgress,progress);
  }else if(k!=="cloudSynced"&&k!=="cloudSyncedAt"&&k!=="restoredFromBackup")throw Error("Unknown record field");
 }
 if(!number(r.minutes)&&!number(r.musicTelemetry?.readDurationMs)&&!date(r.finishedAt)&&!text(r.notes))throw Error("Missing duration");
 return r;
}
function row(r,owner,book,registry){
 if(!plain(r)||r.owner_hash!==owner||r.book_slug!==book||!registry.unit(book,r.chapter))throw Error("Invalid identity");
 const raw=plain(r.payload)?copy(r.payload):r.payload==null?{}:null;if(!raw)throw Error("Invalid payload");
 for(const k of ["minutes","notes","length","intensity","opening","peak"])if(raw[k]===undefined&&r[k]!=null)raw[k]=r[k];
 if(raw.startedAt===undefined&&r.started_at!=null)raw.startedAt=r.started_at;
 if(raw.finishedAt===undefined&&r.finished_at!=null)raw.finishedAt=r.finished_at;
 return {owner_hash:owner,book_slug:book,chapter:r.chapter,tombstone:r.tombstone===true,payload: r.tombstone===true?null:record(raw),revision:typeof r.revision==="string"&&r.revision?r.revision:null,updated_at:date(r.updated_at)?r.updated_at:null};
}
function journal(storage,key){
 function load(){const raw=storage.getItem(key);if(raw==null)return {version:1,pending:{},conflicts:{},reopened:{}};const j=JSON.parse(raw);if(j.version!==1||!plain(j.pending)||!plain(j.conflicts)||!plain(j.reopened))throw Error("Invalid journal");return j}
 function edit(fn){const j=load();fn(j);storage.setItem(key,JSON.stringify(j));}
 return Object.freeze({load,edit});
}
const key=(owner,book,unit)=>JSON.stringify([owner,book,unit]);
function create({storage,storageKey,owner,book,registry,transport,readLocal,applyMissing,capture,current}){
 const j=journal(storage,storageKey);
 let seq=0;const locks=new Set();
 const scope=()=>({owner:owner(),book:book(),token:capture()});
 const valid=c=>!!c.owner&&c.owner===owner()&&c.book===book()&&current(c.token);
 const eligible=(c,n)=>valid(c)&&!!registry.unit(c.book,n);
 const k=(c,n)=>key(c.owner,c.book,n);
 const fail=(code,extra={})=>({ok:false,code,...extra});
 const stable=x=>JSON.stringify(x,(_,v)=>plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const equal=(a,b)=>stable(a)===stable(b);
 function quarantine(c,n,local,remote,reason){j.edit(d=>{d.conflicts[k(c,n)]={local:copy(local),remote:copy(remote),reason}})}
 function reopen(n,revision){
  const c=scope();if(!eligible(c,n))return fail("invalid-unit");
  try{j.edit(d=>{d.reopened[k(c,n)]={revision:revision??null}});return {ok:true}}catch{return fail("journal-failed")}
 }
 async function pull(){
  const c=scope(),attempt=++seq;if(!valid(c))return fail("stale");
  const rows=[],seen=new Set(),cursors=new Set();let cursor=null;
  try{
   for(let page=0;page<100;page++){
    const result=await transport({operation:"page",owner:c.owner,book:c.book,cursor});
    if(!valid(c)||attempt!==seq)return fail("stale");
    if(!result?.ok||!Array.isArray(result.rows))return fail("page-failed");
    for(const raw of result.rows){let r;try{r=row(raw,c.owner,c.book,registry)}catch{return fail("invalid-row")};if(seen.has(r.chapter))return fail("duplicate-row");seen.add(r.chapter);rows.push(r)}
    if(result.next==null)break;
    if(typeof result.next!=="string"||!result.next||cursors.has(result.next)||page===99)return fail("invalid-cursor");
    cursors.add(result.next);cursor=result.next;
   }
   if(!valid(c)||attempt!==seq)return fail("stale");
   const missing=[],conflicts=[];const d=j.load();
   for(const r of rows){const n=r.chapter,local=readLocal(n),id=k(c,n);
    if(r.tombstone){conflicts.push({n,local:local?.record??null,remote:r,reason:"remote-reopened"});continue}
    if(d.reopened[id]||local?.reopened||local?.active){conflicts.push({n,local:local?.record??null,remote:r,reason:"reopened"});continue}
    if(d.pending[id]){conflicts.push({n,local:local?.record??null,remote:r,reason:"pending"});continue}
    if(local?.record){let l;try{l=record(local.record)}catch{l=null};if(!l||!equal(l,r.payload))conflicts.push({n,local:local.record,remote:r,reason:"divergent"});continue}
    missing.push(r);
   }
   j.edit(d=>{for(const x of conflicts){const id=k(c,x.n);if(x.remote.tombstone)d.reopened[id]={revision:x.remote.revision};d.conflicts[id]={local:copy(x.local),remote:copy(x.remote),reason:x.reason}}});
   // Caller must commit the complete batch atomically and recheck local absence.
   if(missing.length)applyMissing(missing);
   return {ok:true,added:missing.length,conflicts:conflicts.map(x=>x.n)};
  }catch{return fail("pull-failed")}
 }
 async function push(n,expectedRevision){
  const c=scope();if(!eligible(c,n))return fail("invalid-unit");
  if(expectedRevision!==null&&(typeof expectedRevision!=="string"||!expectedRevision))return fail("revision-required");
  const id=k(c,n);if(locks.has(id))return fail("duplicate");
  let payload;try{
   const d=j.load(),local=readLocal(n);if(d.pending[id])return fail("verification-required");
   if(d.reopened[id]||local?.reopened||local?.active||!local?.record)return fail("reopened-or-missing");
   if(d.conflicts[id])return fail("conflict-review-required");
   payload=record(local.record);
   j.edit(d=>{d.pending[id]={payload,expectedRevision}});
  }catch{return fail("journal-or-record-invalid")}
  locks.add(id);
  try{
   const r=await transport({operation:"conditionalPush",owner:c.owner,book:c.book,chapter:n,payload:copy(payload),expectedRevision});
   if(!valid(c))return fail("stale",{outcomeUnknown:true});
   if(r?.code==="conflict"){let remote;try{remote=row(r.row,c.owner,c.book,registry)}catch{return fail("verification-required",{outcomeUnknown:true})}
    if(remote.chapter!==n)return fail("verification-required",{outcomeUnknown:true});
    j.edit(d=>{d.conflicts[id]={local:copy(payload),remote,reason:"revision-conflict"};delete d.pending[id]});return fail("conflict")}
   if(!r?.ok)return fail("verification-required",{outcomeUnknown:true});
   const remote=row(r.row,c.owner,c.book,registry);
   if(remote.tombstone||remote.chapter!==n||!remote.revision||!equal(remote.payload,payload))return fail("verification-required",{outcomeUnknown:true});
   j.edit(d=>{delete d.pending[id]});
   return {ok:true,remoteConfirmed:true,revision:remote.revision};
  }catch{return fail("verification-required",{outcomeUnknown:true})}
  finally{locks.delete(id)}
 }
 async function verify(n){
  const c=scope();if(!eligible(c,n))return fail("invalid-unit");const id=k(c,n);
  if(locks.has(id))return fail("duplicate");
  let p;try{p=j.load().pending[id]}catch{return fail("journal-failed")}
  if(!p)return fail("nothing-to-verify");locks.add(id);
  try{
   const r=await transport({operation:"readOne",owner:c.owner,book:c.book,chapter:n});
   if(!valid(c)||!r?.ok)return fail("verification-required",{outcomeUnknown:true});
   const remote=row(r.row,c.owner,c.book,registry);
   if(remote.chapter!==n||!remote.revision||!equal(remote.payload,p.payload))return fail("verification-required",{outcomeUnknown:true});
   j.edit(d=>{delete d.pending[id]});
   return {ok:true,remoteConfirmed:true,revision:remote.revision};
  }catch{return fail("verification-required",{outcomeUnknown:true})}
  finally{locks.delete(id)}
 }
 function review(n){const c=scope();if(!eligible(c,n))return null;return copy(j.load().conflicts[k(c,n)]??null)}
 return Object.freeze({pull,push,verify,reopen,review});
}
root.HSSyncRecovery=Object.freeze({create,record,row,journal});
})(typeof window!=="undefined"?window:globalThis);
