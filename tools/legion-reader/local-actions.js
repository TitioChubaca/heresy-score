// Inside the locked C4 transaction. Only local records can reach this writer.
function localAction(d,command,args,now,E){
 const book=d.books[d.activeBookSlug],chapter=args[0],r=d.done[chapter];
 if(command==="note"){
  const [,notes,intensity]=args;
  if(d.active||!r||typeof notes!=="string"||notes.length>4000)throw Error("note scope");
  r.notes=notes;
  if(intensity!==undefined)r.intensity=intensity;
 }else if(command==="reopen"){
  if(!E.recentlyFinished(d.done,chapter,now)||book.recentFinishSnapshot?.chapter!==chapter)throw Error("expired");
  E.reopen(d,chapter,now);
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
   E.finish(d,now);
  }
  if(previous)delete book.pendingReopens;
 }else throw Error("unknown action");
}
