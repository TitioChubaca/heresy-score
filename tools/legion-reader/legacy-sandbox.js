"use strict";
// Test lab only. Convert a copy of a v0.19.1 reading-backup-v2 into a new local
// identity. Not included in the PWA. Preserve the original file for rollback.
const {randomUUID,createHash}=require("node:crypto");
const assert=require("node:assert/strict");
const ratings={low:"Fraca",good:"Adequada",high:"Excessiva"};
const lengths={short:"Curta",good:"Adequada",long:"Longa"};
function marks(rows){
 assert(Array.isArray(rows));
 return rows.map(({verdict,uri,title,artist,elapsedMs,markedAt})=>{
  const translated=verdict==="fit"?"Encaixou":verdict==="mismatch"?"Fora de cena":verdict;
  return {uri,title,artist,verdict:translated,elapsedMs,markedAt};
 });
}
function convert(w,text){
 const source=JSON.parse(text);
 assert.equal(source.schemaVersion,4);
 assert.equal(source.exportVersion,"reading-backup-v2");
 assert(source.books&&typeof source.books==="object"&&!Array.isArray(source.books));
 const api=w.HSLegionLocal,profile=api.fresh(randomUUID());
 let count=0;
 for(const [slug,book] of Object.entries(source.books)){
  const meta=w.HSBookRegistry.get(slug);
  assert(meta&&meta.order<=6&&(!book.slug||book.slug===slug));
  assert(!Object.keys(book.pendingReopens||{}).length,"unresolved reopen");
  if(book.active){
   const a=book.active;
   assert(!profile.reading.active&&w.HSBookRegistry.unit(slug,a.chapter),"ambiguous active session");
   const cutoff=a.paused?a.pausedAt:Date.parse(source.exportedAt);
   assert(typeof a.paused==="boolean"&&Number.isSafeInteger(cutoff)&&cutoff>=a.resumedAt);
   assert(Number.isSafeInteger(a.elapsedMs)&&a.elapsedMs>=0);
   assert(!a.musicOffsetMs&&!a.resumeFromSavedPoint,"unsupported legacy offset");
   const session={chapter:a.chapter,startedAt:a.startedAt,resumedAt:a.resumedAt,
    elapsedMs:a.elapsedMs+(a.paused?0:cutoff-a.resumedAt),paused:true,pausedAt:cutoff,
    currentTrack:null,trackFeedback:marks(a.trackFeedback),sceneMarkers:a.sceneMarkers??[]};
   if(a.notes!==undefined)session.notes=a.notes;
   if(a.lastSpotifyProgress)session.lastSpotifyProgress=a.lastSpotifyProgress;
   profile.reading.books[slug].active=session;
   profile.reading.activeBookSlug=slug;
   profile.reading.active=session;
  }
  assert(book.done&&typeof book.done==="object"&&!Array.isArray(book.done));
  for(const [n,r] of Object.entries(book.done)){
   assert(/^[1-9]\d*$/.test(n)&&w.HSBookRegistry.unit(slug,+n));
   assert(!r.feedbackIssues?.length,"unmapped feedback");
   const t=r.musicTelemetry;
   assert.equal(t.source,"passive-reading-timer-estimate");
   const result={minutes:r.minutes,startedAt:r.startedAt,finishedAt:r.finishedAt,
    cloudSynced:false,trackFeedback:marks(r.trackFeedback),sceneMarkers:r.sceneMarkers??[],
    musicTelemetry:{source:t.source,readDurationMs:t.readDurationMs,sceneAccuracyVerified:false,
     auditedScoreDurationMs:null,estimatedUnusedMs:null,estimatedRemainingTracks:null,
     lastObservedTrack:null,lastSpotifyProgress:t.lastSpotifyProgress??null}};
   if(r.notes!==undefined)result.notes=r.notes;
   for(const key of ["length","intensity","opening","peak"]){
    if(r[key]==null||r[key]==="")continue;
    const map=key==="length"?lengths:ratings;
    assert(Object.hasOwn(map,r[key]),"unsupported legacy rating");
    result[key]=map[r[key]];
   }
   profile.reading.books[slug].done[n]=result;
   count++;
  }
 }
 assert(count>0||profile.reading.active);
 profile.reading.done=profile.reading.books[profile.reading.activeBookSlug].done;
 profile.revision=1;
 return api.parse(JSON.stringify(profile));
}
// One immutable import receipt and its validated snapshot per lab destination.
// Replays return the same identity even after a lost acknowledgement.
function migrate(w,text,owner,destination){
 assert(["synthetic-a","synthetic-b"].includes(owner));
 const key="legacy-import",api=w.HSLegionLocal;
 const digest=createHash("sha256").update(text).digest("hex");
 const existing=destination.getItem(key);
 if(existing!==null){
  const receipt=JSON.parse(existing);
  assert(receipt.owner===owner&&receipt.digest===digest,"migration conflict");
  const profile=api.parse(receipt.snapshot);
  const current=destination.getItem(api.KEY);
  if(current!==null)assert.equal(api.parse(current).id,profile.id,"profile conflict");
  return {profile,replayed:true};
 }
 assert.equal(destination.getItem(api.KEY),null,"occupied destination");
 const profile=convert(w,text);
 const receipt=JSON.stringify({owner,digest,snapshot:JSON.stringify(profile)});
 destination.setItem(key,receipt);
 assert.equal(destination.getItem(key),receipt,"unconfirmed import");
 return {profile,replayed:false};
}
module.exports={convert,migrate};
