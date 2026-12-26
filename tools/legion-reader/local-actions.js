// Inside the locked C4 transaction. Only local records can reach this writer.
function localAction(d,command,args,now,E){
 const book=d.books[d.activeBookSlug],chapter=args[0],r=d.done[chapter];
 if(command==="scene"){
  if(!d.active||d.active.chapter!==chapter||d.active.paused)throw Error("inactive marker");
  (d.active.sceneMarkers??=[]).push({kind:args[1],elapsedMs:E.elapsed(d,now),at:new Date(now).toISOString()});
 }else if(command==="bookmark"){
  if(!d.active||d.active.chapter!==chapter)throw Error("bookmark scope");
  d.active.lastSpotifyProgress={...args[1],capturedAt:now};
 }else if(command==="mark"){
  if(!d.active||d.active.chapter!==chapter)throw Error("mark scope");
  const marks=d.active.trackFeedback,idx=marks.findIndex(m=>m.uri===args[1].uri);
  const mark={...args[1],elapsedMs:E.elapsed(d,now),markedAt:new Date(now).toISOString()};
  if(idx<0)marks.push(mark);else marks[idx]=mark;
 }else if(command==="note"){
  const [,notes,ratings]=args;
  if(d.active){
   if(d.active.chapter!==chapter||Object.keys(ratings).length)throw Error("note scope");
   d.active.notes=notes;
  }else{
   if(!r)throw Error("missing record");
   r.notes=notes;
   Object.assign(r,ratings);
  }
 }else if(command==="reopen"){
  if(!E.recentlyFinished(d.done,chapter,now)||book.recentFinishSnapshot?.chapter!==chapter)throw Error("expired");
  E.reopen(d,chapter,now);
  if(r.notes!==undefined)d.active.notes=r.notes;
  // Retain only an explicitly validated bookmark.
  for(const k of ["musicOffsetMs","resumeFromSavedPoint"])delete d.active[k];
  delete book.recentFinishSnapshot;
  book.status="not-started";
 }else if(command==="cancel"||command==="finish"){
  const previous=book.pendingReopens?.[chapter];
  if(command==="cancel"){
   if(!d.active?.paused)throw Error("pause first");
   (book.cancelled??=[]).push({...d.active});
   E.cancel(d);
  }else{
   if(previous)(book.superseded??=[]).push({chapter,record:previous.record});
   const notes=d.active.notes;
   E.finish(d,now);
   // An explicit empty string clears a note even when the engine restores a prior record.
   if(notes!==undefined)d.done[chapter].notes=notes;
  }
  if(previous)delete book.pendingReopens;
 }else throw Error("unknown action");
}
