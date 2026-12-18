/* Reading domain: synchronous draft operations; no DOM, storage or network. */
(function(root){
"use strict";
const copy=value=>JSON.parse(JSON.stringify(value));
const parseTime=x=>Number.isFinite(Date.parse(x||""))?Date.parse(x):null;
function makePausedSession(chapter,record,snapshot,now=Date.now()){
 const previous=snapshot?.active||null;
 let ms=Number(record?.musicTelemetry?.readDurationMs);
 if(!Number.isFinite(ms)||ms<0)ms=Number(record?.minutes)*60000;
 if(previous){
  const precise=Number(snapshot?.elapsedMs);
  if(Number.isFinite(precise)&&precise>=0)ms=precise;
 }
 ms=Number.isFinite(ms)&&ms>=0?Math.round(ms):0;
 const started=parseTime(record?.startedAt)||
  parseTime(previous?.startedAt)||(now-ms);
 const observed=record?.musicTelemetry?.lastSpotifyProgress||
  previous?.lastSpotifyProgress||null;
 return {
  chapter,startedAt:started,resumedAt:now,elapsedMs:ms,paused:true,
  pausedAt:now,currentTrack:previous?.currentTrack||null,
  trackFeedback:copy(previous?.trackFeedback||record?.trackFeedback||[]),
  ...(Array.isArray(previous?.sceneMarkers||record?.sceneMarkers)?{sceneMarkers:copy(previous?.sceneMarkers||record.sceneMarkers)}:{}),
  musicOffsetMs:Number.isFinite(Number(previous?.musicOffsetMs))?
   Number(previous.musicOffsetMs):0,
  lastSpotifyProgress:observed?copy(observed):null,
  resumeFromSavedPoint:!!observed
 };
}
function latestDone(done){
 return Object.keys(done||{}).map(Number).filter(n=>Number.isInteger(n)&&n>0&&done[n])
  .sort((a,b)=>b-a)[0]||null;
}
function recentlyFinished(done,n,now=Date.now()){
 const at=parseTime(done?.[n]?.finishedAt);
 return at!==null&&now>=at&&now-at<=48*60*60*1000;
}

function elapsed(state,now=Date.now()){const a=state.active;if(!a)return 0;const base=a.elapsedMs||0;return a.paused?base:base+(now-(a.resumedAt||a.startedAt||now));}
function start(d,registry,chapter,paused=false,now=Date.now()){if(d.active||!registry.unit(d.activeBookSlug,chapter))throw Error("Reading unavailable");d.active={chapter,startedAt:now,resumedAt:now,elapsedMs:0,paused,pausedAt:paused?now:null,currentTrack:null,trackFeedback:[]};}
function pause(d,now=Date.now()){if(!d.active||d.active.paused)return false;d.active.elapsedMs=elapsed(d,now);d.active.paused=true;d.active.pausedAt=now;return true;}
function resume(d,now=Date.now()){if(!d.active||!d.active.paused)return false;d.active.paused=false;d.active.resumedAt=now;d.active.pausedAt=null;return true;}
function cancel(d){
 if(!d.active)return false;
 const chapter=d.active.chapter,b=d.books?.[d.activeBookSlug],pending=b?.pendingReopens?.[chapter];
 // Canceling a reopened session restores its archived record, not an empty log.
 if(pending?.record){d.done[chapter]=copy(pending.record);delete b.pendingReopens[chapter]}
 d.active=null;return true;
}
function finish(d,now=Date.now()){
 if(!d.active)return null;
 const c=d.active.chapter,ms=elapsed(d,now),startedAt=d.active.startedAt;
 const runtime=d.spotify?.chapterRuntime?.[c],lastTrack=d.active.currentTrack;
 // Passive telemetry only. Spotify playback can be paused, resumed or skipped
 // independently, so unused tracks derived from minutes are ESTIMATES.
 let remainingMs=null,remainingTrackEstimate=null;
 if(runtime?.verified&&Array.isArray(runtime.auditTracks)&&Number.isFinite(runtime.durationMs)){
  remainingMs=Math.max(0,runtime.durationMs-ms);
  let consumed=0,index=0;
  while(index<runtime.auditTracks.length&&consumed+runtime.auditTracks[index].seconds*1000<=ms){
   consumed+=runtime.auditTracks[index].seconds*1000;index++;
  }
  remainingTrackEstimate=runtime.auditTracks.length-index;
 }

 const b=d.books[d.activeBookSlug];
 b.recentFinishSnapshot={chapter:c,book:d.activeBookSlug,active:JSON.parse(JSON.stringify(d.active)),elapsedMs:ms,closedAt:now};
 d.done[c]={...(d.done[c]||{}),minutes:Math.max(1,Math.round(ms/60000)),
  startedAt:new Date(startedAt).toISOString(),finishedAt:new Date(now).toISOString(),
  trackFeedback:[...(d.active.trackFeedback||[])],
  musicTelemetry:{source:"passive-reading-timer-estimate",readDurationMs:ms,
   auditedScoreDurationMs:Number.isFinite(runtime?.durationMs)?runtime.durationMs:null,
   estimatedUnusedMs:remainingMs,estimatedRemainingTracks:remainingTrackEstimate,
   lastObservedTrack:lastTrack?.title||null,
   lastSpotifyProgress:d.active.lastSpotifyProgress||
    null,sceneAccuracyVerified:false},
  cloudSynced:false,sceneMarkers:Array.isArray(d.active.sceneMarkers)?[...d.active.sceneMarkers]:[]};
 const suspended=b.pendingReopens?.[c];
 if(suspended){const old=suspended.record||{},fresh=d.done[c];for(const k of ["notes","length","intensity","opening","peak","ending","ambience","transitions","scorePlannedMinutes","feedbackIssues"]){if(fresh[k]===undefined||fresh[k]==="")if(old[k]!==undefined)fresh[k]=JSON.parse(JSON.stringify(old[k]))}delete b.pendingReopens[c];fresh.cloudSynced=false}
 d.active=null;
 return c;
}
function reopen(d,chapter,now=Date.now()){if(d.active||chapter!==latestDone(d.done)||!d.done[chapter])throw Error("Reading unavailable");const book=d.activeBookSlug,b=d.books[book],record=copy(d.done[chapter]);const snapshot=b.recentFinishSnapshot?.book===book&&b.recentFinishSnapshot?.chapter===chapter?b.recentFinishSnapshot:null;b.pendingReopens=b.pendingReopens||{};b.pendingReopens[chapter]={record,reopenedAt:new Date(now).toISOString()};delete d.done[chapter];d.active=makePausedSession(chapter,record,snapshot,now);}
root.HSReadingEngine=Object.freeze({elapsed,start,pause,resume,cancel,finish,reopen,makePausedSession,latestDone,recentlyFinished});
})(typeof window!=="undefined"?window:globalThis);
