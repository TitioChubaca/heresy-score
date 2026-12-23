// Inside the locked C4 transaction. Only local records can reach this writer.
function localAction(d,command,args,now,E){
 const book=d.books[d.activeBookSlug],chapter=args[0],r=d.done[chapter];
 if(command==="note"){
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
  // The isolated format never carries player state.
  for(const k of ["sceneMarkers","musicOffsetMs","lastSpotifyProgress","resumeFromSavedPoint"])delete d.active[k];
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
