/* node tests/bookvi-prelude-spotify.js
   Exact-URI and search-resolution QA for the first 6 Book VI units.
   Fake Spotify only; no account access, audio, tokens or book spoilers. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
function makeScenario(problem){
 const window={dispatchEvent(){}},ctx={
  window,state:{activeBookSlug:"descent-of-angels",active:null,spotify:{
   playlists:{},chapterRuntime:{},auditResults:{},scoreDurations:{}
  }},
  HSBooks:{VI:"descent-of-angels",unitLabel:(_,n)=>n===1?"Prelude":"Capítulo "+(n-1)},
  spotifySyncChapter:async()=>{throw Error("Legacy Spotify flow must not handle Book VI")},
  CustomEvent:function(_,o){this.detail=o.detail},save(){},setTimeout
 };
 vm.runInNewContext(read("scripts/editorial-score-engine.js"),ctx);
 vm.runInNewContext(read("data/descent-of-angels.js"),ctx);
 vm.runInNewContext(read("data/descent-of-angels-future-scores.js"),ctx);
 vm.runInNewContext(read("data/descent-next-scene-review.js"),ctx);
 vm.runInNewContext(read("data/descent-ch09-ch11-cinematic.js"),ctx);
 vm.runInNewContext(read("data/descent-rest-of-book-cinematic.js"),ctx);
 vm.runInNewContext(read("scripts/score-alignment-qa.js"),ctx);
 vm.runInNewContext(read("data/descent-source-anchored-v0191.js"),ctx);
 const data=window.HS_DESCENT_DATA;
 ctx.SCORES=data.scores;ctx.SCORE_META=data.scoreMeta;
 const tracks=new Map(),lookup=new Map();
 let auto=0;
 for(let n=1;n<=25;n++)for(const cue of data.scoreMeta[n].recordingReferences){
  const key=cue.title+"|"+cue.artist;
  let uri=cue.uri||lookup.get(key);
  if(!uri){
   auto++;
   uri="spotify:track:"+String(auto).padStart(22,"0");
  }
  lookup.set(key,uri);
  if(!tracks.has(uri))tracks.set(uri,{
   uri,name:cue.title,artists:[{name:cue.artist}],
   duration_ms:(cue.durationApproxSeconds+
    (problem==="long"&&cue.title==="Majula"?180:0))*1000
  });
 }
 const prelude=data.scoreMeta[1].recordingReferences;
 if(problem==="artist")tracks.get(prelude[0].uri).artists[0].name="Unknown Artist";
 const actual=new Map(),names=new Map();
 let writes=0,created=0,nameWrites=0;
 ctx.spotifyResolveTrack=async(name,artist)=>{
  const uri=lookup.get(name+"|"+artist);
  if(problem==="object")return {uri};
  if(problem==="badformat")return {track:{uri}};
  return uri;
 };
 ctx.spotifyEnsurePlaylist=async n=>{
  const key="descent-of-angels:"+n;
  if(!ctx.state.spotify.playlists[key]){
   created++;
   ctx.state.spotify.playlists[key]={
    id:"test_playlist_"+n,
    url:"https://open.spotify.com/playlist/test_playlist_"+n
   };
   // Reproduce the historical wrong label on already-linked playlists.
   names.set(n,"Heresy Score | IV — Eisenstein | CH "+n);
  }
  return {id:"test_playlist_"+n};
 };
 ctx.spotifyApi=async(endpoint,opt={})=>{
  if(endpoint.startsWith("/tracks/"))return tracks.get("spotify:track:"+endpoint.split("/").pop());
  const mName=endpoint.match(/^\/playlists\/test_playlist_(\d+)$/);
  if(mName){
   const n=Number(mName[1]);
   if(opt.method==="PUT"){
    nameWrites++;
    names.set(n,JSON.parse(opt.body).name);
    return {};
   }
   return {id:"test_playlist_"+n,name:names.get(n)};
  }
  const m=endpoint.match(/^\/playlists\/test_playlist_(\d+)\/items/);
  if(m){
   const n=Number(m[1]);
   if(opt.method==="PUT"){
    writes++;
    actual.set(n,JSON.parse(opt.body).uris.slice());
    return {snapshot_id:"fake"+writes};
   }
   return {items:(actual.get(n)||[]).map(uri=>({item:tracks.get(uri)})),next:null};
  }
  throw Error("Unmocked Spotify API: "+endpoint);
 };
 vm.runInNewContext(read("scripts/spotify-bookvi-pilot.js"),ctx);
 return {ctx,data,metrics:()=>({writes,created,nameWrites,names,tracksByUnit:[1,2,3,4,5,6].map(n=>(actual.get(n)||[]).length)})};
}
(async()=>{
 const ok=makeScenario();
 assert.equal(ok.data.chapters[0].unitId,"prelude");
 assert.equal(ok.data.chapters[1].unitId,"ch01");
 assert.equal(ok.data.chapters[2].unitId,"ch02");
 assert.equal(Object.keys(ok.data.scores).length,25);
 assert.equal(ok.data.scoreMeta[1].editorialStatus,"PILOT_FULL_AUDIO_UNVERIFIED");
 for(let n=1;n<=6;n++){
  await ok.ctx.spotifySyncChapter(n);
  const runtime=ok.ctx.state.spotify.chapterRuntime[n];
  assert.equal(runtime.verified,true);
  assert.equal(runtime.status,"WITHIN_RANGE");
  assert.equal(runtime.trackCount,({1:6,2:8,3:8,4:9,5:6,6:8})[n]);
  const expected=ok.data.scoreMeta[n].recordingReferences
    .reduce((sum,c)=>sum+c.durationApproxSeconds*1000,0);
  assert.equal(runtime.durationMs,expected,"Exactly the authored full recordings must be confirmed");
  assert(Math.abs(runtime.durationMs-runtime.targetMs)<=60000);
  assert.equal(ok.ctx.state.spotify.playlists["descent-of-angels:"+n].sourceVerifiedBy,"0.19.1");
 }
 assert.equal(ok.metrics().writes,6);
 assert.equal(ok.metrics().created,6);
 assert.deepEqual(ok.metrics().tracksByUnit,[6,8,8,9,6,8]);
 for(let n=1;n<=6;n++)await ok.ctx.spotifySyncChapter(n);
 assert.equal(ok.metrics().writes,6,"Repeat preflight must not rewrite preverified playlists");
 assert.equal(ok.metrics().created,6,"Repeat preflight must not duplicate playlists");
 const wrong=makeScenario("artist");
 await assert.rejects(()=>wrong.ctx.spotifySyncChapter(1),/Gravação indisponível\/divergente/i);
 assert.equal(wrong.metrics().writes,0);
 assert.equal(wrong.metrics().created,0);
 const tooLong=makeScenario("long");
 await assert.rejects(()=>tooLong.ctx.spotifySyncChapter(1),/(?:validação editorial|fora da meta)/i);
 assert.equal(tooLong.metrics().writes,0);
 assert.equal(tooLong.metrics().created,0);
 const resolvedObject=makeScenario("object");
 await resolvedObject.ctx.spotifySyncChapter(7);
 assert.equal(resolvedObject.ctx.state.spotify.chapterRuntime[7].verified,true,
  "Spotify {uri} objects must be normalized before GET and playlist write");
 const unexpected=makeScenario("badformat");
 await assert.rejects(()=>unexpected.ctx.spotifySyncChapter(7),/URI de faixa válida/i);
 assert.equal(unexpected.metrics().created,0,"Bad format must not create playlist");
 assert.equal(unexpected.metrics().writes,0,"Bad format must not write playlist");
 for(const n of [7,8,9]){
  await ok.ctx.spotifySyncChapter(n);
  const runtime=ok.ctx.state.spotify.chapterRuntime[n];
  assert(runtime.verified,"Source-reviewed unit "+n+" must pass exact mock confirmation");
  assert.equal(runtime.trackCount,ok.data.scores[n].length);
  assert.equal(runtime.editorialStatus,"SCENE_MAPPED_AUDIO_UNVERIFIED");
 }
 for(const n of [10,11,12]){
  await ok.ctx.spotifySyncChapter(n);
  const runtime=ok.ctx.state.spotify.chapterRuntime[n];
  assert(runtime.verified,"Source-reviewed narrative Chapter "+(n-1)+" must pass metadata readback");
  assert.equal(runtime.trackCount,ok.data.scores[n].length);
  assert.equal(runtime.editorialStatus,"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED");
  const desired=ok.ctx.window.HSBookVIQA.playlistTitle(n);
  assert.equal(ok.metrics().names.get(n),desired,"The title must say Book VI and the *narrative* chapter number");
  assert(desired.includes("Livro VI")&&desired.includes("Capítulo "+String(n-1).padStart(2,"0")));
  assert(!/Eisenstein|Livro IV/.test(desired));
 }
 for(const n of [13,15,20,24,25]){
  await ok.ctx.spotifySyncChapter(n);
  const status=ok.ctx.state.spotify.chapterRuntime[n];
  assert(status.verified,"Each independent full-book source map should preflight: "+n);
  assert.equal(status.trackCount,ok.data.scores[n].length);
  assert.equal(status.editorialStatus,n>=17?"SOURCE_ANCHORED_AUDIO_UNVERIFIED":"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED");
 }
 const beforeTracks=ok.metrics().writes;
 const beforeTitleWrites=ok.metrics().nameWrites;
 const fixed=await ok.ctx.window.HSBookVIQA.repairExistingTitles();
 assert(fixed.checked>=12);
 assert.equal(fixed.updated,0,"Already repaired names must be idempotent");
 assert.equal(ok.metrics().writes,beforeTracks,"Name repairs must not modify track arrays");
 assert.equal(ok.metrics().nameWrites,beforeTitleWrites,"Title repairs must not repeat successful writes");
 // A previously verified/linked playlist with a stale Book IV label should
 // be repaired without creating a duplicate or touching its music.
 ok.metrics().names.set(3,"Heresy Score // Eisenstein // CH 03");
 const titleRepair=await ok.ctx.window.HSBookVIQA.repairTitle(3);
 assert.equal(titleRepair.changed,true);
 assert.equal(ok.metrics().writes,beforeTracks);
 assert.equal(ok.metrics().names.get(3),ok.ctx.window.HSBookVIQA.playlistTitle(3));
 await assert.rejects(()=>ok.ctx.spotifySyncChapter(26),/curadoria musical piloto/i);
 console.log("PASS Book VI 0.18.5: exact-recording readback, three new source-mapped chapters, stable IDs, corrected playlist titles, no music writes for renaming, archived scores.");
})().catch(err=>{console.error(err);process.exitCode=1});
