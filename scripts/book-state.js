/* Heresy Score book-state migration, v3. Pure functions for safe local-first archives. */
(function(root){
"use strict";
const IV="flight-of-the-eisenstein",V="fulgrim",VI="descent-of-angels",VERSION=4;
function createBookState(registry){
 const metadata=registry.list();
 const VALID_BOOKS=new Set(metadata.map(b=>b.slug));
 const defaults=new Map([[IV,"completed"],[V,"completed"],[VI,"not-started"]]);
 const fallback=VALID_BOOKS.has(IV)?IV:metadata[0]?.slug;
 if(!fallback)throw Error("Empty book registry");
const copy=x=>JSON.parse(JSON.stringify(x===undefined?{}:x));
function ensureBook(books,slug,title,chapterCount,status){
 if(!books[slug] || typeof books[slug]!=="object")books[slug]={};
 const b=books[slug];b.slug=slug;b.title=title;
 if(b.chapterCount===undefined)b.chapterCount=chapterCount;
 if(!b.done||typeof b.done!=="object"||Array.isArray(b.done))b.done={};
 if(!b.status)b.status=status;
 return b;
}
function migrate(raw){
 const state=raw&&typeof raw==="object"?raw:{};
 if(!state.books||typeof state.books!=="object")state.books={};
 const active=VALID_BOOKS.has(state.activeBookSlug)?state.activeBookSlug:fallback;
 const legacyDone=state.done&&typeof state.done==="object"?state.done:{};
 for(const meta of metadata){
  const b=ensureBook(state.books,meta.slug,meta.title,meta.unitCount,defaults.get(meta.slug)||"not-started");
  if(meta.slug===V){
   if(b.chapterCount==null)b.chapterCount=meta.unitCount;
   if(!b.rating)b.rating={value:3,max:5,unit:"Dreadnoughts",source:"reader-confirmed 2026-11-20"};
   if(Object.keys(b.done||{}).filter(k=>b.done[k]&&+k>=1&&+k<=meta.unitCount).length>=meta.unitCount)b.status="completed";
  }else b.chapterCount=meta.unitCount;
 }
 const iv=state.books[IV];
 // Only the currently selected Book IV may replenish Book IV from legacy state.done.
 // This guards against a Book V reload polluting historical IV logs.
 if(active===IV){
  for(const [chapter,record] of Object.entries(legacyDone)){
   if(!iv.done[chapter])iv.done[chapter]=copy(record);
   else if((record.finishedAt||"")>(iv.done[chapter].finishedAt||""))
    iv.done[chapter]=copy(record);
  }
  if(state.active && !iv.active)iv.active=copy(state.active);
 }
 state.activeBookSlug=active;
 // Old versions kept Spotify runtime keyed solely by chapter number. Capture
 // the currently selected book before the first cross-book switch; no tokens.
 if(state.spotify&&!state.books[active].spotifyAuditSnapshot){
  state.books[active].spotifyAuditSnapshot={
   chapterRuntime:copy(state.spotify.chapterRuntime||{}),
   scoreDurations:copy(state.spotify.scoreDurations||{}),
   auditResults:copy(state.spotify.auditResults||{})
  };
 }
 state.done=copy(state.books[active].done);
 state.active=state.books[active].active?copy(state.books[active].active):null;
 state.schemaVersion=VERSION;
 return state;
}
function persistActive(state){
 if(!state.books)state.books={};
 const slug=state.activeBookSlug||fallback;
 const b=state.books[slug];
 if(!b)throw Error("Unknown book "+slug);
 b.done=copy(state.done||{});
 b.active=state.active?copy(state.active):null;
 if(state.spotify){b.spotifyAuditSnapshot={
  chapterRuntime:copy(state.spotify.chapterRuntime||{}),
  scoreDurations:copy(state.spotify.scoreDurations||{}),
  auditResults:copy(state.spotify.auditResults||{})
 };}
 state.schemaVersion=VERSION;
 return state;
}
function switchBook(state,slug){
 if(!VALID_BOOKS.has(slug)||!state.books || !state.books[slug])throw Error("Book not in archive: "+slug);
 if(state.active)throw Error("Finish or cancel the current reading session before switching books");
 if(slug===state.activeBookSlug)return state;
 persistActive(state);
 state.activeBookSlug=slug;
 state.done=copy(state.books[slug].done);
 state.active=state.books[slug].active?copy(state.books[slug].active):null;
 state.spotify=state.spotify||{};
 const snapshot=state.books[slug].spotifyAuditSnapshot||{};
 state.spotify.chapterRuntime=copy(snapshot.chapterRuntime||{});
 state.spotify.scoreDurations=copy(snapshot.scoreDurations||{});
 state.spotify.auditResults=copy(snapshot.auditResults||{});
 state.spotify.playlistId="";state.spotify.playlistUrl="";
 return state;
}
function unitLabel(slug,sequenceIndex){
 const n=Number(sequenceIndex),unit=registry.unit(slug,n);
 if(unit)return unit.label;
 if(slug===VI){
  if(n===1)return "Prelude";
  if(n===25)return "Aftermath";
  if(n>=2&&n<=24)return "Capítulo "+(n-1);
 }
 return "Capítulo "+String(n).padStart(2,"0");
}
return {IV,V,VI,VERSION,migrate,persistActive,switchBook,unitLabel,validSlugs:[...VALID_BOOKS],metadata:slug=>registry.get(slug),unitLimits:()=>Object.fromEntries(metadata.map(b=>[b.slug,b.unitCount]))};
}
root.HSBooks=createBookState(root.HSBookRegistry);
root.HSBooks.createBookState=createBookState;
})(typeof window!=="undefined"?window:globalThis);
