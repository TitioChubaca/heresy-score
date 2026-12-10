/* v0.19.1 — Prove the old flaw and reject recurrence of cinematic cue drift.
   Original manuscript is private; tests contain ONLY numeric scene anchors. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const scope={window:{}};
for(const p of ["data/descent-of-angels.js","data/descent-of-angels-future-scores.js",
 "data/descent-next-scene-review.js","data/descent-ch09-ch11-cinematic.js",
 "data/descent-rest-of-book-cinematic.js","scripts/score-alignment-qa.js"])
 vm.runInNewContext(read(p),scope);
const old=scope.window.HS_DESCENT_DATA;
const qa=scope.window.HSScoreAlignment;
assert.equal(qa.version,"0.19.1");
const exposed=qa.check(old.scoreMeta[17]);
assert.equal(exposed.ok,false,"Old duration-complete score actually misses source markers");
assert(exposed.maxAnchorDriftSeconds>150,
 "User's observed historical mismatch must be reproduced, not merely asserted");
const oldPrevious=[];
for(let n=1;n<=16;n++)oldPrevious.push(JSON.stringify(old.scoreMeta[n].recordingReferences));
vm.runInNewContext(read("data/descent-source-anchored-v0191.js"),scope);
const d=scope.window.HS_DESCENT_DATA,rev=scope.window.HSBookVIAnchorRevision;
assert.equal(rev.revisedUnits,9);
assert.equal(rev.audioApproved,false);
assert.equal(rev.emperorThemeStatus,"INTRODUCED_NOT_SONICALLY_VALIDATED");
assert.equal(rev.report.length,9);
for(let n=1;n<=16;n++)
 assert.equal(JSON.stringify(d.scoreMeta[n].recordingReferences),oldPrevious[n-1],
  "Historical playlists 1–16 must not be silently reauthored");
for(let n=17;n<=25;n++){
 const m=d.scoreMeta[n],r=m.recordingReferences;
 assert.equal(m.sceneReview.reviewed,true);
 assert.equal(m.sceneReview.fullAudioReviewed,false);
 assert.equal(m.sceneReview.dynamicsReviewed,false);
 assert.equal(m.editorialStatus,"SOURCE_ANCHORED_AUDIO_UNVERIFIED");
 assert.equal(m.sceneAnchorQA?.status,"SOURCE_POSITION_REVIEWED");
 assert(r.every(c=>c.fullAudioQA?.fullListeningReviewed===false));
 assert(r.every(c=>c.recurrenceEvidence&&c.motifFamily&&c.album));
 const result=qa.check(m);
 assert.equal(result.ok,true,"Cumulative playback must land near source positions: "+n);
 assert.equal(result.status,"TEMPORALLY_ALIGNED");
 assert(result.maxAnchorDriftSeconds<=75);
 assert.equal(result.criticalFailed,0);
 assert(result.criticalCount>=1);
 assert(Math.abs(result.durationDifferenceSeconds)<=60);
 assert.equal(result.fullAudioApproved,false);
 assert.equal(new Set(r.map(c=>c.title+"|"+c.artist)).size,r.length);
 if(n!==25)assert(new Set(r.map(c=>c.album)).size>=3);
}
const n=17,m=d.scoreMeta[n];
assert.equal(m.estimatedMinutes,19,"Chapter 16 must use the measured reader tempo");
assert.equal(m.recordingReferences.length,10);
assert.equal(m.recordingReferences.at(-1).title,"The Might of the Emperor");
assert.equal(m.recordingReferences.at(-1).durationApproxSeconds,137);
assert(m.recordingReferences.at(-1).uri?.startsWith("spotify:track:"));
const actual=qa.check(m);
assert(actual.maxAnchorDriftSeconds<35,
 "Important passage is now close in time, not ~4 minutes early");
assert(Math.abs(actual.critical[0].deltaSeconds)<=15,
 "Critical cue entry should sit very near the independently sourced milestone");
const broken={...m,editorialPositions:m.editorialPositions.map((a,i)=>
 i===9?.74:a)};
assert.equal(qa.check(broken).ok,false,
 "Audit must catch a fake editor marker pushed to conceal bad musical placement");
const wrongDurations=m.recordingReferences.map(c=>c.durationApproxSeconds);
wrongDurations[1]+=120;
assert.equal(qa.check(m,wrongDurations).ok,false,
 "Exact Spotify lengths can invalidate an approved catalogue-time score");
const statuses=new Set(Array.from({length:14},(_,i)=>d.scoreMeta[12+i].editorialStatus));
assert(statuses.has("SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED")&&
 statuses.has("SOURCE_ANCHORED_AUDIO_UNVERIFIED"),
 "The earlier score versions must not be misrepresented as equivalently audited");
const raw=read("data/descent-source-anchored-v0191.js");
for(const hint of ["<p class","filepos=","NOVEL_PASSAGE","PRIVATE_CHAPTER_TEXT",
 "fullChapterSource","futureStorySummary"])
 assert(!raw.includes(hint),"No source prose or plot descriptions allowed in public code");
const html=read("index.html"),sw=read("sw.js"),spotify=read("scripts/spotify-bookvi-pilot.js");
assert(html.includes('src="./scripts/score-alignment-qa.js"'));
assert(html.includes('src="./data/descent-source-anchored-v0191.js"'));
assert(sw.includes('"./scripts/score-alignment-qa.js"'));
assert(sw.includes('"./data/descent-source-anchored-v0191.js"'));
assert(sw.includes('heresy-score-v0191'));
assert(spotify.includes("anchorAudit=window.HSScoreAlignment?.check"));
assert(read("scripts/app-build.js").includes('version:"0.19.1"'));
console.log("PASS cumulative anchor timing: old misfit reproduced, 9 units corrected, critical cue protected, full-audio remains explicitly unverified.");
