"use strict";
// Experimental snapshot of the existing reading state + validated journal. No auth/cache/Spotify credentials.
function create({registry,projectRecord,validateJournal}){
 const clone=x=>JSON.parse(JSON.stringify(x));
 const fields=(x,keys)=>Object.fromEntries(keys.filter(k=>x&&Object.hasOwn(x,k)&&(x[k]===null||["string","number","boolean"].includes(typeof x[k]))).map(k=>[k,x[k]]));
 const record=x=>{const r=projectRecord(Object.fromEntries(Object.entries(x||{}).filter(([k])=>["minutes","scorePlannedMinutes","notes","length","intensity","opening","peak","ending","ambience","transitions","startedAt","finishedAt","readingType","trackFeedback","sceneMarkers","feedbackIssues","musicTelemetry","cloudSynced","cloudSyncedAt","restoredFromBackup"].includes(k))));return {...r,...fields(x,["cloudSynced","cloudSyncedAt","restoredFromBackup"])}};
 function session(x){if(!x)return null;const r=fields(x,["chapter","startedAt","resumedAt","elapsedMs","paused","pausedAt","musicOffsetMs","resumeFromSavedPoint","musicRestoredAt","musicRestoredTrack","musicRestoredPositionMs"]);
 for(const k of ["musicRestoredTrack","musicRestoredPositionMs"])if(Object.hasOwn(x,k)&&(!Number.isSafeInteger(x[k])||x[k]<0))throw Error("Invalid restored playback position");
 if(Object.hasOwn(x,"musicRestoredAt")&&(typeof x.musicRestoredAt!=="string"||!Number.isFinite(Date.parse(x.musicRestoredAt))))throw Error("Invalid restored playback timestamp");if(x.currentTrack!==undefined)r.currentTrack=x.currentTrack===null?null:fields(x.currentTrack,["uri","title","artist"]);if(x.lastSpotifyProgress!==undefined)r.lastSpotifyProgress=x.lastSpotifyProgress===null?null:fields(x.lastSpotifyProgress,["uri","positionMs","capturedAt","playlistId"]);if(x.trackFeedback)r.trackFeedback=projectRecord({minutes:0,trackFeedback:x.trackFeedback}).trackFeedback;if(x.sceneMarkers)r.sceneMarkers=projectRecord({minutes:0,sceneMarkers:x.sceneMarkers}).sceneMarkers;return r}
 function map(book,x,fn){const out={};for(const [k,v] of Object.entries(x||{})){if(!/^[1-9][0-9]*$/.test(k)||!registry.unit(book,+k))throw Error("unit");out[k]=fn(v)}return out}
 function project(state){
  if(!registry.get(state.activeBookSlug)||state.schemaVersion!==4)throw Error("schema");
  const books={};for(const b of registry.list()){const x=state.books[b.slug];if(!x)throw Error("book");const active=b.slug===state.activeBookSlug?state.active:x.active;
   const r={...fields(x,["slug","title","chapterCount","status"]),done:map(b.slug,b.slug===state.activeBookSlug?state.done:x.done,record),active:session(active)};
   if(active&&!registry.unit(b.slug,active.chapter))throw Error("session");
   if(x.rating)r.rating=fields(x.rating,["value","max","unit","source"]);
   if(x.pendingReopens)r.pendingReopens=map(b.slug,x.pendingReopens,v=>({...fields(v,["reopenedAt"]),record:record(v.record)}));
   if(x.recentFinishSnapshot){const v=x.recentFinishSnapshot;r.recentFinishSnapshot={...fields(v,["chapter","book","elapsedMs","closedAt"]),active:session(v.active)}}
   books[b.slug]=r;
  }
  const active=books[state.activeBookSlug],out={schemaVersion:4,activeBookSlug:state.activeBookSlug,books,done:clone(active.done),active:clone(active.active)};
  // Preserve synthetic playlist associations by the original registry keys. Never copy OAuth fields.
  if(state.spotify?.playlists!==undefined){
   const valid=new Set(registry.list().flatMap(b=>b.units.map(u=>registry.playlistKey(b.slug,u.index)))),playlists={};
   for(const [key,value] of Object.entries(state.spotify.playlists)){if(!valid.has(key)||!value||typeof value.id!=="string"||!/^MockPlaylist[A-Za-z0-9]+$/.test(value.id))throw Error("Unsupported playlist association in synthetic backup");playlists[key]={id:value.id}}
   out.spotify={playlists};
  }
  return out;
 }
 function exportSnapshot(owner,state,journal){if(!/^synthetic-[ab]$/.test(owner))throw Error("synthetic owner required");return {version:1,owner,reading:project(state),journal:validateJournal(journal,owner)}}
 function restoreSnapshot(raw,owner,{read,replace}){
  if(!raw||raw.version!==1||raw.owner!==owner)throw Error("identity/version");
  const next=exportSnapshot(owner,raw.reading,raw.journal);
  if(JSON.stringify(raw)!==JSON.stringify(next))throw Error("unrecognized snapshot fields");
  if(read()!==null)throw Error("restore only into empty isolated destination");
  replace(clone(next));return next;
 }
 return {exportSnapshot,restoreSnapshot};
}
if(typeof module!=="undefined"&&module.exports)module.exports={create};else globalThis.HSArqLabBackup=Object.freeze({create});
