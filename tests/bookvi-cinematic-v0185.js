/* Node-only v0.18.5 QA: private-novel-free public release and motifs. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const w={window:{}};
for(const source of ["data/descent-of-angels.js",
 "data/descent-of-angels-future-scores.js",
 "data/descent-next-scene-review.js",
 "data/descent-ch09-ch11-cinematic.js",
 "data/descent-rest-of-book-cinematic.js",
 "scripts/score-alignment-qa.js",
 "data/descent-source-anchored-v0191.js"])vm.runInNewContext(read(source),w);
const data=w.window.HS_DESCENT_DATA,review=w.window.HSBookVICinematic0911;
assert.equal(review.version,"0.18.5");
assert.deepEqual([...review.units],[10,11,12]);
assert.equal(review.fullAudioReviewed,false);
assert.equal(review.spotifyAccountVerified,false);
const counts=[12,8],seconds=[2001,1220],targets=[1975,1196];
for(let i=0;i<2;i++){
 const n=i+10,cues=data.scoreMeta[n].recordingReferences;
 assert.equal(data.chapters[n-1].unitId,"ch"+String(n-1).padStart(2,"0"),
  "Technical unit "+n+" is narrative Chapter "+(n-1));
 assert.equal(cues.length,counts[i]);
 assert.equal(cues.reduce((s,c)=>s+c.durationApproxSeconds,0),seconds[i]);
 assert.equal(Math.round(data.scoreMeta[n].estimatedMinutes*60),targets[i]);
 assert(Math.abs(seconds[i]-targets[i])<=35,"Target preserved, not padded");
 assert.equal(data.scoreMeta[n].editorialStatus,"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED");
 assert.equal(data.scoreMeta[n].sceneReview.reviewed,true);
 assert.equal(data.scoreMeta[n].sceneReview.fullAudioReviewed,false);
 assert.equal(data.scoreMeta[n].sceneReview.dynamicsReviewed,false);
 assert.equal(data.scoreMeta[n].sceneReview.spotifyRecordingVerified,false);
 assert(cues.every(c=>c.uri===null&&c.fullAudioQA.status==="NOT_ANALYZED"));
 assert(cues.every(c=>c.motifFamily&&c.role&&c.artist&&c.title));
 assert.equal(new Set(cues.map(c=>c.title+"|"+c.artist)).size,cues.length);
 assert(data.scoreMeta[n].editorialPositions.every((at,j,a)=>
  at>=0&&at<1&&(j===0||at>a[j-1])));
 assert.equal(data.scores[n].length,cues.length);
}
for(let n=1;n<=9;n++)assert.notEqual(data.scoreMeta[n].editorialStatus,
 "SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED","Do not alter played music");
for(let n=13;n<=25;n++){
 assert.equal(data.scoreMeta[n].sceneReview?.reviewed,true,
  "Future chapter "+n+" is source reviewed but remains spoiler-locked");
 assert.equal(data.scoreMeta[n].editorialStatus,n>=17?"SOURCE_ANCHORED_AUDIO_UNVERIFIED":"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED");
 assert.equal(data.scoreMeta[n].sceneReview.fullAudioReviewed,false);
}
const all=Array.from({length:2},(_,i)=>data.scoreMeta[10+i].recordingReferences);
assert(all.some(a=>a.some(c=>c.artist==="Olivier Deriviere")),
 "A Plague Tale expands cinematic palette");
assert(all.every(a=>!a.some(c=>["Decisive Battle","Mantis Lords","Hornet"].includes(c.title))),
 "Avoid boss-fight music the reader disliked");
assert(all.flat().filter(c=>c.motifFamily==="looming-conflict"&&c.artist==="Olivier Deriviere"&&c.title==="Inquisition").length===2,
 "Cross-chapter motif uses exact Spotify album track title 'Inquisition'");
assert(!all.flat().some(c=>c.title==="The Inquisition"),
 "Do not use alternate official catalogue title that fails Spotify exact-name validation");
assert(all.map(a=>a.some(c=>c.motifFamily==="looming-conflict")).every(Boolean),
 "Recurring pressure motif has consistent deliberate placement");
assert.equal(data.scoreMeta[10].recordingReferences[4].motifFamily,"order-oath");
const musicSource=read("data/descent-ch09-ch11-cinematic.js");
// Search for structural leakage of the source itself without storing
// even forbidden future names inside this public test file.
for(const marker of ["filepos=","<blockquote","<p height=","PRIVATE_NOVEL_EXCERPT",
 "STORY_SCENE_MAP_TEXT","NOVEL_CHAPTER_QUOTE"]){
 assert(!musicSource.includes(marker),"Private story material must not ship");
}
const index=read("index.html"),sw=read("sw.js");
assert(index.includes('src="./data/descent-ch09-ch11-cinematic.js"'));
assert(index.indexOf('src="./data/descent-ch09-ch11-cinematic.js"')<
 index.indexOf('src="./scripts/book-switch.js"'));
assert(sw.includes('"./data/descent-ch09-ch11-cinematic.js"'));
assert(sw.includes('heresy-score-v0191'));
assert(read("scripts/app-build.js").includes('version:"0.19.1"'));
const spotify=read("scripts/spotify-bookvi-pilot.js");
assert(spotify.includes('playlistTitle=n=>"Heresy Score | Livro VI'));
assert(spotify.includes('await repairTitle(n)'));
assert(spotify.includes('repairExistingTitles'));
console.log("PASS historical IX–X scores preserved; XI+ handled by full-book 0.19.0 audit.");
