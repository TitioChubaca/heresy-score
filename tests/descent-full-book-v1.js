/* Run via node tests/descent-full-book-v1.js */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ctx={window:{},console};vm.runInNewContext(read("data/descent-of-angels.js"),ctx);
const early=JSON.stringify(ctx.window.HS_DESCENT_DATA.scores);
vm.runInNewContext(read("data/descent-of-angels-future-scores.js"),ctx);
vm.runInNewContext(read("data/descent-next-scene-review.js"),ctx);
vm.runInNewContext(read("data/descent-ch09-ch11-cinematic.js"),ctx);
vm.runInNewContext(read("data/descent-rest-of-book-cinematic.js"),ctx);
vm.runInNewContext(read("scripts/score-alignment-qa.js"),ctx);
vm.runInNewContext(read("data/descent-source-anchored-v0191.js"),ctx);
const d=ctx.window.HS_DESCENT_DATA,full=ctx.window.HSBookVIFullDraft;
assert.equal(d.chapters.length,25);
assert.equal(Object.keys(d.scores).length,25);
assert.equal(JSON.stringify(Object.fromEntries(Array.from({length:6},(_,i)=>[i+1,d.scores[i+1]]))),early);
assert.equal(full.catalogRecords>=50,true,"Verified official catalogs must offer a meaningful choice");
const supported=new Set(["atmosphere","dialogue","suspense","action","aftermath","closing","transition"]);
let total=0;
for(let n=7;n<=25;n++){
 const unit=d.scoreMeta[n],refs=unit.recordingReferences;
 assert.equal(unit.editorialStatus,n<=9?"SCENE_MAPPED_AUDIO_UNVERIFIED":n>=17?"SOURCE_ANCHORED_AUDIO_UNVERIFIED":"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED","No plan is audio-approved");
 assert(unit.sceneReview?.reviewed,"Every remaining chapter has its own private source review");
 assert(refs.length>=1&&refs.length<=18,"Reasonable cue count "+n);
 assert.equal(refs.length,d.scores[n].length);
 assert.equal(unit.editorialPositions.length,refs.length);
 assert(unit.editorialPositions.every((v,i)=>v>=0&&v<=1&&(i===0||v>=unit.editorialPositions[i-1])));
 assert(refs.every(r=>supported.has(r.role)&&r.fullAudioQA.status==="NOT_ANALYZED"));
 assert.equal(new Set(refs.map(r=>r.title+"|"+r.artist)).size,refs.length,"No duplicate recording inside chapter "+n);
 const totalSec=refs.reduce((s,r)=>s+r.durationApproxSeconds,0),target=Math.round(unit.estimatedMinutes*60);
 const difference=totalSec-target;
 assert(difference>=-45&&difference<=60,"Unit "+n+" catalog duration drift "+difference+" sec; re-curate");
 assert.equal(unit.stage,n<=9?"SCENE_MAPPED_SPOTIFY_PENDING":n>=17?"SOURCE_ANCHOR_TIMED_SPOTIFY_PENDING":"SOURCE_MAPPED_SPOTIFY_PENDING");
 total+=refs.length;
}
assert.equal(d.scoreMeta[25].recordingReferences.length,1,"Aftermath must not be padded with extra tracks");
assert.equal(d.chapters[24].unitId,"aftermath");
assert(full.ranges[7].count>10&&full.ranges[25].count===1);
assert.equal(ctx.window.HSBookVINextSceneReview.units.join(","),"7,8,9");
assert.equal(ctx.window.HSBookVICinematic0911.units.join(","),"10,11,12");
assert.equal(ctx.window.HSBookVIFullEditorial.units,14);
assert.equal(ctx.window.HSBookVIFullEditorial.candidates,113);
assert(!read("data/descent-of-angels-future-scores.js").includes("Zahariel"),
 "Private narrative people and future story beats must not leak into public cue code");
assert(read("styles/themes/horus-heresy.css").includes('data-hs-ui-series="warhammer-30k"'));
const sw=read("sw.js"),html=read("index.html");
assert(sw.includes('"./data/descent-of-angels-future-scores.js"'));
assert(sw.includes('"./data/descent-next-scene-review.js"'));
assert(sw.includes('"./data/descent-ch09-ch11-cinematic.js"'));
assert(sw.includes('"./data/descent-rest-of-book-cinematic.js"'));
assert(sw.includes('"./styles/themes/horus-heresy.css"'));
assert(html.indexOf('src="./data/descent-of-angels-future-scores.js"')>
 html.indexOf('src="./data/descent-of-angels.js"'));
assert(html.indexOf('src="./data/descent-of-angels-future-scores.js"')<
 html.indexOf('src="./scripts/book-switch.js"'));
assert(/version:"0\.19\.1"/.test(read("scripts/app-build.js")));
assert(sw.includes('const CACHE="heresy-score-v0191"'));
console.log("PASS full 25 unit music-only draft ("+total+" new cues), timing budgets, soundtrack metadata, privacy and isolated Warhammer UI theme.");
