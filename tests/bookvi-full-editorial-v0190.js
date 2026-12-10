/* Complete Book VI musical audit, NO private novel included. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const scope={window:{}};
for(const p of ["data/descent-of-angels.js","data/descent-of-angels-future-scores.js",
 "data/descent-next-scene-review.js","data/descent-ch09-ch11-cinematic.js",
 "data/descent-rest-of-book-cinematic.js",
 "scripts/score-alignment-qa.js",
 "data/descent-source-anchored-v0191.js"])vm.runInNewContext(read(p),scope);
const book=scope.window.HS_DESCENT_DATA;
const full=scope.window.HSBookVIFullEditorial;
assert.equal(book.chapters.length,25);
assert.equal(full.version,"0.19.1");
assert.equal(full.units,14);
assert(full.candidates>=110&&full.candidates<118,"Revision must not artificially pad chapters");
assert.equal(full.catalogSourceCount,6);
assert(full.uniqueRecordings>=45&&full.uniqueRecordings<=60,"Library uses many distinct recordings");
assert.equal(full.reviewedThrough,25);
assert.equal(full.humanFullAudioApproved,false);
assert.equal(full.spotifyAccountVerified,false);
assert.equal(new Set(Array.from(full.report, r=>r.unit)).size,14);
let cuesTotal=0;
const recordingUses=new Map(),albumUses=new Map();
for(let n=12;n<=25;n++){
 const m=book.scoreMeta[n],ref=m.recordingReferences;
 assert.equal(m.editorialStatus,n>=17?"SOURCE_ANCHORED_AUDIO_UNVERIFIED":"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED");
 assert.equal(m.sceneReview.reviewed,true,"Chapter review required for "+n);
 assert.equal(m.sceneReview.musicalArcMapped,true);
 assert.equal(m.sceneReview.recurringMotifsReviewed,true);
 assert.equal(m.sceneReview.fullAudioReviewed,false);
 assert.equal(m.sceneReview.spotifyRecordingVerified,false);
 assert.equal(m.sceneReview.dynamicsReviewed,false);
 assert.equal(m.stage,n>=17?"SOURCE_ANCHOR_TIMED_SPOTIFY_PENDING":"SOURCE_MAPPED_SPOTIFY_PENDING");
 assert.equal(ref.length,book.scores[n].length);
 assert.equal(ref.length,m.editorialPositions.length,"Each cue has its own private-source offset");
 assert.equal(m.editorialPositions[0],0);
 for(let j=1;j<m.editorialPositions.length;j++)
  assert(m.editorialPositions[j]>m.editorialPositions[j-1]);
 assert.equal(new Set(Array.from(ref,c=>c.title+"|"+c.artist)).size,ref.length);
 assert(ref.every(c=>(c.uri===null||/^spotify:track:[A-Za-z0-9]{22}$/.test(c.uri))&&c.required&&c.fullAudioQA.status==="NOT_ANALYZED"));
 assert(ref.every(c=>c.album&&c.catalogSource&&c.motifFamily&&c.role));
 const total=ref.reduce((s,c)=>s+c.durationApproxSeconds,0);
 const target=Math.round(m.estimatedMinutes*60);
 assert(total>=target-45&&total<=target+60,"Duration must fit without filler "+n);
 for(const c of ref){
  const k=c.title+"|"+c.artist;
  recordingUses.set(k,(recordingUses.get(k)||0)+1);
  albumUses.set(c.album,(albumUses.get(c.album)||0)+1);
 }
 cuesTotal+=ref.length;
 if(n<25)assert(new Set(Array.from(ref,c=>c.album)).size>=3,
  "Do not use one composer/album by convenience at "+n);
}
assert.equal(cuesTotal,full.candidates);
for(let n=17;n<=25;n++)assert(scope.window.HSScoreAlignment.check(book.scoreMeta[n]).ok,
 "Source-audited score must not move a cue away from its intended paragraph");
assert(recordingUses.size>=45);
assert(albumUses.size>=6);
assert.equal(book.scoreMeta[25].recordingReferences.length,1);
assert.equal(book.scoreMeta[25].finalCueIndex,0);
for(let n=1;n<=11;n++)
 assert(!book.scoreMeta[n].sceneReview?.method?.includes("private-reader-supplied-mobi-chapter-specific"),
  "Already-played score "+n+" cannot be silently replaced");
const src=read("data/descent-rest-of-book-cinematic.js");
for(const disallowed of ["<p class","filepos=","BEGIN_PRIVATE_NOVEL","PRIVATE_STORY_MAP",
 "quotedPassage","futurePlotText","narrativeSummary"]){
 assert(!src.includes(disallowed),"Never publish source text or a plot map");
}
const html=read("index.html"),sw=read("sw.js"),engine=read("scripts/bookvi-read-ahead.js");
assert(html.includes('src="./data/descent-rest-of-book-cinematic.js"'));
assert(html.indexOf('src="./data/descent-rest-of-book-cinematic.js"')<
 html.indexOf('src="./scripts/book-switch.js"'));
assert(sw.includes('"./data/descent-rest-of-book-cinematic.js"'));
assert(sw.includes('heresy-score-v0191'));
assert(read("scripts/app-build.js").includes('version:"0.19.1"'));
assert(engine.includes("prepareAll")&&engine.includes("hsPrepareWholeBook"));
assert(engine.includes("document.visibilityState"));
console.log("PASS full Book VI: 25 units retained, 9 revised source-timed units, 6+ catalog sources, per-cue anchor gate, full-audio unapproved.");
