"use strict";
// Test lab only. Convert a copy of a v0.19.1 reading-backup-v2 into a new local
// identity. Not included in the PWA. Preserve the original file for rollback.
const {randomUUID}=require("node:crypto");
const assert=require("node:assert/strict");
const ratings={low:"Fraca",good:"Adequada",high:"Excessiva"};
const lengths={short:"Curta",good:"Adequada",long:"Longa"};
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
  assert(!book.active&&!Object.keys(book.pendingReopens||{}).length,"finish legacy session first");
  assert(book.done&&typeof book.done==="object"&&!Array.isArray(book.done));
  for(const [n,r] of Object.entries(book.done)){
   assert(/^[1-9]\d*$/.test(n)&&w.HSBookRegistry.unit(slug,+n));
   assert(!r.feedbackIssues?.length,"unmapped feedback");
   const t=r.musicTelemetry;
   assert.equal(t.source,"passive-reading-timer-estimate");
   const result={minutes:r.minutes,startedAt:r.startedAt,finishedAt:r.finishedAt,
    cloudSynced:false,trackFeedback:r.trackFeedback,sceneMarkers:r.sceneMarkers??[],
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
 assert(count>0);
 profile.revision=1;
 return api.parse(JSON.stringify(profile));
}
module.exports={convert};
