"use strict";
// Offline diagnostic only. No storage writes, transport, migration or backup activation.
// The proof descriptor must be produced by a separately authenticated server, never trusted from a browser.
const crypto=require("node:crypto"),{world,fieldDiff}=require("../arq01c4/dry-run");
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const stable=x=>JSON.stringify(x,(_,v)=>object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const ownerHash=code=>crypto.createHash("sha256").update(code,"utf8").digest("hex");
const validHash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k));
const readingKeys=["schemaVersion","activeBookSlug","books","done","active"];
const uiKeys=["view","archiveFilter","showAllChapters"];
const musicKeys=["clientId","accessToken","refreshToken","expiresAt","deviceId","deviceName","deviceActive","lastDeviceError","playlistId","playlistUrl","playlists","trackCache","chapterRuntime","auditResults","scoreDurations"];
const cloudKeys=["url","anonKey","token","enabled","lastSync","lastError","userDisabled"];
const bookKeys=["slug","title","chapterCount","status","rating","done","active","pendingReopens","recentFinishSnapshot","spotifyAuditSnapshot"];
const playlistFields=["id","url","durationMs","trackCount","finalCueIndex","scoreSignature","preflightComplete","verifiedAt","verifiedSequence","sourceVerifiedBy","lastCorrection","editorialStatus","connectedFromUserFolder","editorialFit"];
const runtimeFields=["durationMs","targetMs","trackCount","finalCueIndex","auditTracks","auditTargetMs","auditOrderMatches","verified","verifiedAt","status","sourceSignature","autoFitResult","editorialStatus","missingTracks","partial"];
const fitFields=["source","uris","removedIndexes","addedCues","plannedMs","targetMs","mode","anchorLoss"];
function checkFields(x,keys,path,unknown){
 if(!object(x)){unknown.push(path);return false}
 for(const k of Object.keys(x))if(!keys.includes(k))unknown.push(path+"/"+k);
 return true
}
function checkMap(x,path,unknown,visit){
 if(!object(x)){unknown.push(path);return}
 for(const [k,v] of Object.entries(x))visit(v,path+"/"+k,k)
}
function inspectRuntime(x,path,unknown){
 if(!checkFields(x,["chapterRuntime","scoreDurations","auditResults"],path,unknown))return;
 for(const k of Object.keys(x)){
  if(k==="chapterRuntime")checkMap(x[k],path+"/"+k,unknown,(r,p)=>{
   if(!checkFields(r,runtimeFields,p,unknown))return;
   if(Object.hasOwn(r,"auditTracks")){
    if(!Array.isArray(r.auditTracks))unknown.push(p+"/auditTracks");
    else r.auditTracks.forEach((t,i)=>checkFields(t,["position","title","seconds"],p+"/auditTracks/"+i,unknown))
   }
  });
  if(k==="auditResults")checkMap(x[k],path+"/"+k,unknown,(r,p)=>checkFields(r,["status","at","message"],p,unknown));
  if(k==="scoreDurations")checkMap(x[k],path+"/"+k,unknown,(v,p)=>{if(v!==null&&(typeof v!=="number"||!Number.isFinite(v)))unknown.push(p)});
 }
}

const result=(format,blockers,extra={})=>({format,activationAllowed:false,blockers:[...new Set(blockers)],...extra});
function inspect(raw,{proof=null,destinationEmpty=false}={}){
 let data;
 try{if(typeof raw!=="string"||Buffer.byteLength(raw)>6000000)throw Error();data=JSON.parse(raw);if(!object(data))throw Error()}catch{return result("invalid",["invalid-source"])}
 // Reject hazardous keys anywhere, even in empty objects. Do not report arbitrary field values or secrets.
 const queue=[[data,0]];let inspected=0;
 while(queue.length){
  const [x,depth]=queue.pop();
  if(++inspected>250000||depth>64)return result("invalid",["source-complexity-limit"]);
  if(x&&typeof x==="object")for(const [k,v] of Object.entries(x)){
   if(["__proto__","prototype","constructor"].includes(k))return result("invalid",["unsafe-key"]);
   queue.push([v,depth+1])
  }
 }
 const format=data.exportVersion==="reading-backup-v2"?"reading-backup-v2":"local-state";
 const blockers=["remote-reconciliation-required","operational-activation-not-implemented"],deferred=[],excluded=[],unknown=[];
 const add=(p,k)=>p.push(k);
 if(![3,4].includes(data.schemaVersion))return result(format,["schema-unsupported"]);
 if(!destinationEmpty)blockers.push("destination-occupied-or-unverified");
 const proofShape=proof&&validHash(proof.ownerHash)&&typeof proof.readerId==="string"&&/^[a-f0-9-]{36}$/.test(proof.readerId)&&proof.verified===true;
 if(!proofShape)blockers.push("authenticated-binding-required");
 if(format==="reading-backup-v2"){
  if(!exact(data,["schemaVersion","exportVersion","exportedAt","books"]))blockers.push("unknown-envelope");
  blockers.push("backup-unbound-provenance-required","backup-missing-selection-and-music");
 }else{
  for(const k of Object.keys(data)){
   if(uiKeys.includes(k))add(deferred,k);
   else if(![...readingKeys,"cloud","spotify","playlistUrl"].includes(k))add(unknown,k);
  }
  if(typeof data.cloud?.token!=="string"||!proofShape||ownerHash(data.cloud.token)!==proof.ownerHash)blockers.push("owner-proof-mismatch");
  if(Object.hasOwn(data,"playlistUrl"))add(deferred,"playlistUrl");
  if(Object.hasOwn(data,"cloud")){
   if(!object(data.cloud))unknown.push("cloud");
   else for(const k of Object.keys(data.cloud)){
    if(!cloudKeys.includes(k))unknown.push("cloud/"+k);
    else if(["token","anonKey","url","lastError"].includes(k))excluded.push("cloud/"+k);
    else deferred.push("cloud/"+k);
   }
  }
  if(Object.hasOwn(data,"spotify")){
   if(!object(data.spotify))unknown.push("spotify");
   else for(const k of Object.keys(data.spotify)){
    if(!musicKeys.includes(k))unknown.push("spotify/"+k);
    else if(["accessToken","refreshToken","clientId","expiresAt","lastDeviceError"].includes(k))excluded.push("spotify/"+k);
    else deferred.push("spotify/"+k);
   }
  }
 }
 const {w,R,contract}=world();
 const books=data.books;
 if(!object(books))return result(format,[...blockers,"books-missing"],{deferred,excluded,unknown});
 const ids=R.list().map(b=>b.slug),validKeys=new Set(R.list().flatMap(b=>b.units.map(u=>R.playlistKey(b.slug,u.index))));
 const mappedKeys=object(data.spotify?.playlists)?Object.keys(data.spotify.playlists):[];
 if(data.spotify?.playlists!==undefined&&!object(data.spotify.playlists))blockers.push("playlist-map-invalid");
 if(mappedKeys.some(k=>!validKeys.has(k)))blockers.push("playlist-key-invalid");
 if(mappedKeys.some(k=>!object(data.spotify.playlists[k])||typeof data.spotify.playlists[k].id!=="string"||!data.spotify.playlists[k].id))blockers.push("playlist-id-invalid");
 if(mappedKeys.length)blockers.push("playlist-equivalence-unverified");
 if(object(data.spotify)){
  const sp=data.spotify;
  if(Object.hasOwn(sp,"playlists"))checkMap(sp.playlists,"spotify/playlists",unknown,(entry,p)=>{
   if(!checkFields(entry,playlistFields,p,unknown))return;
   if(Object.hasOwn(entry,"editorialFit")&&checkFields(entry.editorialFit,fitFields,p+"/editorialFit",unknown)){
    const a=entry.editorialFit.addedCues;
    if(a!==undefined){if(!Array.isArray(a))unknown.push(p+"/editorialFit/addedCues");else a.forEach((v,i)=>checkFields(v,["title","role","afterIndex"],p+"/editorialFit/addedCues/"+i,unknown))}
   }
  });
  if(Object.hasOwn(sp,"trackCache"))checkMap(sp.trackCache,"spotify/trackCache",unknown,(v,p)=>{if(typeof v!=="string")checkFields(v,["uri","durationMs","title","artist"],p,unknown)});
  inspectRuntime(Object.fromEntries(["chapterRuntime","scoreDurations","auditResults"].filter(k=>Object.hasOwn(sp,k)).map(k=>[k,sp[k]])),"spotify",unknown)
 }

 if(Object.keys(books).some(k=>!ids.includes(k))||ids.some(k=>!object(books[k])))blockers.push("book-registry-incomplete-or-unknown");
 const core={},records=[];
 for(const b of R.list()){
  const x=books[b.slug];if(!object(x))continue;
  const prefix="books/"+b.slug;
  core[b.slug]={};
  for(const k of Object.keys(x)){
   if(k==="spotifyAuditSnapshot"){deferred.push(prefix+"/"+k);inspectRuntime(x[k],prefix+"/"+k,unknown);continue}
   if(k==="spotify"||k==="token"){excluded.push(prefix+"/"+k);blockers.push("unexpected-book-credential-container");continue}
   if(!bookKeys.includes(k))unknown.push(prefix+"/"+k);
   core[b.slug][k]=copy(x[k]);
  }
  if(x.slug!==b.slug||x.title!==b.title||x.chapterCount!==b.unitCount||!object(x.done))blockers.push("book-metadata-or-logs-invalid");
  if(object(x.done))for(const [n,r] of Object.entries(x.done)){
   if(!R.unit(b.slug,Number(n))||String(Number(n))!==n||!object(r))blockers.push("record-unit-invalid");
   else records.push({book:b.slug,index:Number(n),unitId:R.unit(b.slug,Number(n)).id,playlistKey:R.playlistKey(b.slug,Number(n)),requiresReconciliation:true});
  }
  if(x.active&&(!R.unit(b.slug,x.active.chapter)||x.done?.[x.active.chapter]))blockers.push("session-unit-or-completion-conflict");
  if(x.pendingReopens&&Object.keys(x.pendingReopens).length)blockers.push("legacy-reopen-review-required");
  if(x.recentFinishSnapshot&&(x.recentFinishSnapshot.book!==b.slug||!R.unit(b.slug,x.recentFinishSnapshot.chapter)||x.recentFinishSnapshot.active?.chapter!==x.recentFinishSnapshot.chapter))blockers.push("finish-snapshot-scope-invalid");
 }
 const activeBooks=ids.filter(k=>core[k]?.active);
 if(activeBooks.length>1)blockers.push("multiple-active-sessions");
 if(format==="local-state"){
  if(!ids.includes(data.activeBookSlug)||!object(core[data.activeBookSlug]))blockers.push("active-book-invalid");
  else if(!object(data.done)||stable(data.done)!==stable(core[data.activeBookSlug].done)||stable(data.active??null)!==stable(core[data.activeBookSlug].active??null))blockers.push("divergent-alias");
  if(activeBooks.some(k=>k!==data.activeBookSlug))blockers.push("inactive-book-session");
 }
 const diffs=[];
 try{
  if(ids.some(k=>!core[k]))throw Error("missing");
  // Comparison-only projection. Pick a book for alias projection; never output this fabricated
  // selection or the dummy empty journals as a migration. No normalization of raw fields first.
  const slug=format==="local-state"&&ids.includes(data.activeBookSlug)?data.activeBookSlug:ids[0];
  const input={schemaVersion:4,activeBookSlug:slug,books:core,done:core[slug].done,active:core[slug].active??null};
  const projected=contract.exportAll("synthetic-b",input,w.HSArqRuntime.emptyJournal(),w.HSArqRuntime.emptyMusic()).reading;
  diffs.push(...fieldDiff(core,projected.books));
  if(diffs.some(x=>x.kind==="removed"||x.kind==="changed"))blockers.push("reading-projection-loss");
 }catch{blockers.push("reading-projection-rejected")}
 if(unknown.length)blockers.push("unknown-fields");
 // Legacy has no durable operation IDs. A local cloudSynced flag is not a CAS receipt;
 // a false or absent flag cannot prove a write never committed. Do not fabricate journals.
 return result(format,blockers,{schemaVersion:data.schemaVersion,records,readingDiffs:diffs,deferred,excluded,unknown,playlistKeys:mappedKeys.length,registryUnits:validKeys.size,sourceUnchanged:true});
}
module.exports={inspect,ownerHash};
