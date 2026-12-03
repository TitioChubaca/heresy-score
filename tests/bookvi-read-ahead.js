/* node tests/bookvi-read-ahead.js
   No network/Spotify account. Tests 3-slot auto preflight and guardrails. */
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../scripts/bookvi-read-ahead.js"),"utf8");
const events={},timers=[],status={textContent:""},retry={disabled:false,onclick:null};
const wholeButton={disabled:false,onclick:null},wholeStatus={textContent:""};
const panel={innerHTML:"",hidden:false,style:{},querySelector:s=>({
 "#hsReadAheadStatus":status,"#hsReadAheadRetry":retry,
 "#hsPrepareWholeBook":wholeButton,"#hsWholeBookStatus":wholeStatus
})[s]||null};
const document={visibilityState:"visible",getElementById:()=>({before(){}}),createElement:()=>panel,
 addEventListener:(name,fn)=>{events["document:"+name]=fn}};
const window={addEventListener:(name,fn)=>{events[name]=fn}};
const state={activeBookSlug:"descent-of-angels",active:null,done:{},spotify:{
 playlists:{},chapterRuntime:{},auditResults:{},playlistId:"old",playlistUrl:"old-url"
}};
const books={VI:"descent-of-angels",unitLabel:(_,n)=>n===1?"Prelude":"Capítulo "+(n-1)};
const chapters=Array.from({length:25},(_,i)=>({number:i+1,title:i?"CHAPTER "+i:"PRELUDE"}));
const SCORES=Object.fromEntries(Array.from({length:25},(_,i)=>[i+1,[["Cue "+(i+1),"Composer"]]]));
const SCORE_META=Object.fromEntries(Array.from({length:19},(_,i)=>i+7).map(n=>[n,{sceneReview:{reviewed:true}}]));
let calls=[],renders=0;
const ctx={window,document,state,HSBooks:books,chapters,SCORES,SCORE_META,
 spotifyConnected:()=>true,
 spotifySyncChapter:async n=>{calls.push(n);state.spotify.chapterRuntime[n]={verified:true,status:"WITHIN_RANGE",durationMs:1000,targetMs:1000}},
 save(){},render(){renders++},
 setTimeout(fn){timers.push(fn);return timers.length},clearTimeout(){}};
window.HSScoreReadiness={spotifyPrepared:n=>state.spotify.chapterRuntime[n]?.verified===true};
window.HSBookVIQA={repairTitle:async()=>({changed:false})};
vm.runInNewContext(source,ctx);
(async()=>{
 assert.equal(window.HSBookVIReadAhead.windowSize,3);
 assert(timers.length>0,"First authenticated foreground launch schedules an automatic preflight");
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3","Only three upcoming units are prepared");
 assert.equal(state.spotify.playlistId,"old","Read-ahead must not steal the active Spotify pointer");
 assert.equal(state.spotify.playlistUrl,"old-url");
 assert.match(status.textContent,/Verificadas 3\/3/);
 await window.HSBookVIReadAhead.prepare();
 assert.equal(calls.join(","),"1,2,3","Do not repeat successful audits on render");
 state.done[1]={minutes:17};state.done[2]={minutes:22};state.done[3]={minutes:23};
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3,4,5,6","After Prelude and Chapters 1–2, prepare Chapters 3–5 (indices 4–6)");
 assert.match(status.textContent,/Verificadas 3\/3/,"Next three Spotify units verified");
 await window.HSBookVIReadAhead.prepare();
 assert.equal(calls.join(","),"1,2,3,4,5,6","No duplicate preflights");
 state.done[4]={minutes:25};
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3,4,5,6,7","Now prepare Chapter 6 after Chapter 3");
 state.done[5]={minutes:12};state.done[6]={minutes:23};
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3,4,5,6,7,8,9",
  "After six completed units, prepare next three chapter-specific plans");
 state.done[7]={minutes:39};state.done[8]={minutes:24};state.done[9]={minutes:1};
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3,4,5,6,7,8,9,10,11,12",
  "After eight narrative chapters, exactly IX–XI must be preflighted");
 assert.match(status.textContent,/Verificadas 3\/3/);
 state.done[10]={minutes:33};
 await window.HSBookVIReadAhead.prepare(true);
 assert.equal(calls.join(","),"1,2,3,4,5,6,7,8,9,10,11,12,13",
  "Narrative Chapter XII now has a source-reviewed preflight");
 assert.equal(typeof window.HSBookVIReadAhead.prepareAll,"function");
 const result=await window.HSBookVIReadAhead.prepareAll();
 assert.equal(result,true,"Whole-book preflight must finish successfully");
 assert.equal(new Set(calls).size,25);
 assert.equal(calls.length,25,"One manual foreground preflight prepares all 25 total units");
 assert.equal(calls[calls.length-1],25,"Aftermath included in one-time batch");
 assert.match(wholeStatus.textContent,/15\/15 playlists verificadas/);
 assert.equal(state.spotify.playlistId,"old");
 assert.equal(state.spotify.playlistUrl,"old-url");
 state.active={chapter:11};
 await window.HSBookVIReadAhead.prepare(true);
 const inactive=await window.HSBookVIReadAhead.prepareAll();
 assert.equal(inactive,false);
 assert.equal(calls.length,25,"No Spotify mutations during active reading");
 console.log("PASS 25-unit one-time authenticated preparation, zero duplicate writes, 3-unit automatic buffer and active-reading guard.");
})().catch(e=>{console.error(e);process.exitCode=1});
