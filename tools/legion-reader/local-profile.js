/* Local-only adapter for the existing registry, reader, persistence and scoped policy.
 * No legacy state access, network authentication or sync entitlement. */
(function(root){
"use strict";
const R=root.HSBookRegistry,B=root.HSBooks,E=root.HSReadingEngine,P=root.HSPersistence;
const KEY="hs-archivum-020",FORMAT="hs-archivum-backup-020-27",MAX=2000000,MAX_NOTE=4000;
const copy=x=>JSON.parse(JSON.stringify(x));
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>stable(a)===stable(b);
const fail=()=>{throw Error("Perfil local incompatível")};
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const keys=(x,required,allowed=required)=>{if(!plain(x)||!required.every(k=>Object.hasOwn(x,k))||Object.keys(x).some(k=>!allowed.includes(k)))fail()};
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const uid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const range=["Fraca","Adequada","Excessiva"];
const feedback={
 intensity:["Intensidade da trilha","Não ouvi",...range],
 length:["Duração da trilha","Curta","Adequada","Longa"],
 opening:["Abertura",...range],peak:["Pico",...range],
 ending:["Encerramento",...range],ambience:["Ambiência",...range],
 transitions:["Transições","Naturais","Adiantadas","Atrasadas","Irregulares"]
};
const feedbackKeys=Object.keys(feedback);
function validateFeedback(values){
 for(const k of feedbackKeys){
  if(!Object.hasOwn(values,k)||values[k]==="Sem avaliação")continue;
  if(k!=="intensity"&&values.intensity==="Não ouvi")fail();
  if(!feedback[k].slice(1).includes(values[k]))fail();
 }
}
const validNote=x=>typeof x==="string"&&x.length<=MAX_NOTE;
const sessionCommands=["pause","resume","cancel","finish"];
const emptyMusic={chapterRuntime:{},scoreDurations:{},auditResults:{}};
function fresh(id){
 const books=Object.fromEntries(R.list().map(b=>[b.slug,{done:{},active:null,status:"not-started"}]));
 return {format:FORMAT,id,revision:0,reading:B.migrate({activeBookSlug:"legion",books})};
}
function validMarks(marks){
 if(!Array.isArray(marks)||marks.length>1000)return false;
 return marks.every(mark=>{
  keys(mark,["uri","title","artist","verdict","elapsedMs","markedAt"]);
  return typeof mark.uri==="string"&&/^spotify:track:[a-zA-Z0-9]{22}$/.test(mark.uri)&&
   ["Encaixou","Faltou energia","Fora de cena"].includes(mark.verdict)&&integer(mark.elapsedMs)&&
   [mark.title,mark.artist].every(x=>typeof x==="string"&&x.length<=400)&&
   typeof mark.markedAt==="string"&&Number.isFinite(Date.parse(mark.markedAt));
 });
}
function progress(p){
 if(p===null)return;
 keys(p,["uri","positionMs","capturedAt","playlistId"]);
 if(typeof p.uri!=="string"||!/^spotify:track:[a-zA-Z0-9]{22}$/.test(p.uri)||
    typeof p.playlistId!=="string"||!/^[a-zA-Z0-9]{22}$/.test(p.playlistId)||
    !integer(p.positionMs)||!integer(p.capturedAt))fail();
}
function validScenes(marks){
 return Array.isArray(marks)&&marks.length<=80&&marks.every(mark=>{
  keys(mark,["kind","elapsedMs","at"]);
  return ["need-action","need-calm"].includes(mark.kind)&&integer(mark.elapsedMs)&&typeof mark.at==="string"&&Number.isFinite(Date.parse(mark.at));
 });
}
function session(a,slug){
 if(a===null)return;
 const required=["chapter","startedAt","resumedAt","elapsedMs","paused","pausedAt","currentTrack","trackFeedback"];
 keys(a,required,[...required,"notes","lastSpotifyProgress","sceneMarkers"]);
 if(Object.hasOwn(a,"sceneMarkers")&&!validScenes(a.sceneMarkers))fail();
 if(Object.hasOwn(a,"lastSpotifyProgress"))progress(a.lastSpotifyProgress);
 if(Object.hasOwn(a,"notes")&&!validNote(a.notes))fail();
 if(!R.unit(slug,a.chapter)||![a.startedAt,a.resumedAt,a.elapsedMs].every(integer)||a.resumedAt<a.startedAt||
  typeof a.paused!=="boolean"||a.currentTrack!==null||!validMarks(a.trackFeedback)||
  (a.paused?(!integer(a.pausedAt)||a.pausedAt<a.resumedAt):a.pausedAt!==null))fail();
}
function record(r){
 // Strictly constrain to the local engine's natural output. No legacy or remote receipts.
 keys(r,["minutes","startedAt","finishedAt","trackFeedback","musicTelemetry","cloudSynced","sceneMarkers"],
 ["minutes","startedAt","finishedAt","trackFeedback","musicTelemetry","cloudSynced","sceneMarkers","notes",...feedbackKeys]);
 validateFeedback(r);
 if(r.cloudSynced!==false||!validMarks(r.trackFeedback)||!validScenes(r.sceneMarkers)||
  !integer(r.minutes)||r.minutes<1||typeof r.startedAt!=="string"||typeof r.finishedAt!=="string"||
  !Number.isFinite(Date.parse(r.startedAt))||!Number.isFinite(Date.parse(r.finishedAt))||
  Date.parse(r.finishedAt)<Date.parse(r.startedAt)||Object.hasOwn(r,"notes")&&!validNote(r.notes))fail();
 const t=r.musicTelemetry;
 keys(t,["source","readDurationMs","auditedScoreDurationMs","estimatedUnusedMs","estimatedRemainingTracks","lastObservedTrack","lastSpotifyProgress","sceneAccuracyVerified"]);
 progress(t.lastSpotifyProgress);
 if(t.source!=="passive-reading-timer-estimate"||!integer(t.readDurationMs)||t.sceneAccuracyVerified!==false||
   ["auditedScoreDurationMs","estimatedUnusedMs","estimatedRemainingTracks","lastObservedTrack"].some(k=>t[k]!==null)||
   r.minutes!==Math.max(1,Math.round(t.readDurationMs/60000)))fail();
 // Also use D1's record field validator; no normalization, removal or invented values.
 root.HSSyncRecovery.record(r);
}
function validate(p){
 keys(p,["format","id","revision","reading"],["format","id","revision","reading","links"]);
 if(Object.hasOwn(p,"links")){
  if(!plain(p.links))fail();
  for(const [key,value] of Object.entries(p.links)){
   const [book,unit]=key.split(":");
   if(key!==book+":"+unit||!R.unitById(book,unit)||typeof value!=="string"||!/^[a-zA-Z0-9]{22}$/.test(value))fail();
  }
 }if(p.format!==FORMAT||!uid(p.id)||!integer(p.revision))fail();
 const s=p.reading;keys(s,["activeBookSlug","books","done","active","schemaVersion"],["activeBookSlug","books","done","active","schemaVersion","spotify"]);
 if(s.schemaVersion!==4||!R.get(s.activeBookSlug))fail();
 keys(s.books,R.list().map(b=>b.slug));
 if(Object.hasOwn(s,"spotify")&&!same(s.spotify,{...emptyMusic,playlistId:"",playlistUrl:""}))fail();
 for(const meta of R.list()){
  const b=s.books[meta.slug];
  keys(b,["slug","title","chapterCount","status","done","active"],["slug","title","chapterCount","status","done","active","recentFinishSnapshot","spotifyAuditSnapshot","pendingReopens","cancelled","superseded"]);
  if(b.slug!==meta.slug||b.title!==meta.title||b.chapterCount!==meta.unitCount||
   !["not-started","completed"].includes(b.status)||!plain(b.done))fail();
  if(b.status==="completed"&&Object.keys(b.done).length!==meta.unitCount)fail();
  for(const [n,r] of Object.entries(b.done)){if(!/^[1-9][0-9]*$/.test(n)||!R.unit(meta.slug,+n))fail();record(r)}
  session(b.active,meta.slug);
  for(const field of ["cancelled","superseded"])if(Object.hasOwn(b,field)&&!Array.isArray(b[field]))fail();
  for(const a of b.cancelled||[]){session(a,meta.slug);if(!a?.paused)fail()}
  for(const old of b.superseded||[]){
   keys(old,["chapter","record"]);if(!R.unit(meta.slug,old.chapter))fail();record(old.record);
  }
  if(Object.hasOwn(b,"pendingReopens")){
   if(!b.active||b.recentFinishSnapshot)fail();
   keys(b.pendingReopens,[String(b.active.chapter)]);
   const old=b.pendingReopens[b.active.chapter];
   keys(old,["record","reopenedAt"]);record(old.record);
   if(typeof old.reopenedAt!=="string"||!Number.isFinite(Date.parse(old.reopenedAt))||
      Date.parse(old.reopenedAt)<Date.parse(old.record.finishedAt)||
      Date.parse(old.record.startedAt)!==b.active.startedAt||
      b.active.elapsedMs<old.record.musicTelemetry.readDurationMs)fail();
  }
  if(b.active&&(meta.slug!==s.activeBookSlug||b.done[b.active.chapter]))fail();
  if(Object.hasOwn(b,"spotifyAuditSnapshot")&&!same(b.spotifyAuditSnapshot,emptyMusic))fail();
  if(Object.hasOwn(b,"recentFinishSnapshot")){
   const f=b.recentFinishSnapshot;keys(f,["chapter","book","active","elapsedMs","closedAt"]);
   session(f.active,meta.slug);
   if(!f.active||!same(f.active.sceneMarkers||[],b.done[f.chapter]?.sceneMarkers)||!same(f.active.trackFeedback,b.done[f.chapter]?.trackFeedback)||f.book!==meta.slug||f.chapter!==f.active.chapter||!b.done[f.chapter]||!integer(f.elapsedMs)||!integer(f.closedAt)||
     f.closedAt!==Date.parse(b.done[f.chapter].finishedAt)||f.elapsedMs!==b.done[f.chapter].musicTelemetry.readDurationMs||
     f.elapsedMs!==E.elapsed({active:f.active},f.closedAt))fail();
  }
 }
 if(!same(s.done,s.books[s.activeBookSlug].done)||!same(s.active,s.books[s.activeBookSlug].active))fail();
 return p;
}
// Decode the old numeric layout in memory. The original storage string stays
// untouched for optimistic locking until an explicit user transaction.
function upgrade26(p){
 const s=p.reading,b=s?.books?.legion;
 if(b?.chapterCount!==26||!plain(b.done)||Object.hasOwn(p.links||{},"legion:p1-ch13"))fail();
 if(s.activeBookSlug==="legion"&&(!same(s.done,b.done)||!same(s.active,b.active)))fail();
 const remap=n=>{
  const target=R.fromLegion26(n);
  if(!target)fail();
  return target.index;
 };
 const mapKeys=rows=>{
  if(!plain(rows))fail();
  return Object.fromEntries(Object.entries(rows).map(([k,v])=>{
   if(!/^[1-9]\d*$/.test(k))fail();
   return [remap(+k),v];
  }));
 };
 b.done=mapKeys(b.done);
 if(Object.hasOwn(b,"pendingReopens"))b.pendingReopens=mapKeys(b.pendingReopens);
 const last=b.recentFinishSnapshot;
 for(const entry of [b.active,last,last?.active,...(b.cancelled||[]),...(b.superseded||[])]){
  if(entry!=null)entry.chapter=remap(entry.chapter);
 }
 if(b.status==="completed"){
  if(Object.keys(b.done).length!==26)fail();
  b.status="not-started";
 }
 b.chapterCount=R.get("legion").unitCount;
 if(s.activeBookSlug==="legion"){s.done=b.done;s.active=b.active}
 p.format=FORMAT;
 return p;
}
function parse(raw){
 if(typeof raw!=="string"||!fits(raw))fail();
 const p=JSON.parse(raw);
 // Only exact exports from this format. Reject duplicate JSON keys, altered whitespace and other formats.
 if(JSON.stringify(p)!==raw)fail();
 return validate(p.format==="hs-archivum-backup-020"?upgrade26(p):p);
}
// Two million UTF-8 bytes is also the file picker's limit.
function fits(s){return s.length<=MAX&&encodeURIComponent(s).replace(/%../g,".").length<=MAX}
function create({storage,locks,uuid,now=()=>Date.now()}){
 let raw=storage.getItem(KEY),profile=raw===null?fresh(uuid()):parse(raw),busy=false,blocked=false;
 validate(profile);
 let state=profile.reading,unit=next(state.activeBookSlug),status="ready";
 function next(slug){const b=state.books[slug];return R.unit(slug,b.active?.chapter)?.id||R.get(slug).units.find(u=>!b.done[u.index])?.id||R.get(slug).units[0].id}
 const lock=fn=>locks.request(KEY,{mode:"exclusive"},fn);
 const current=()=>!blocked&&storage.getItem(KEY)===raw;
 function check(){try{return current()}catch{blocked=true;return false}}
 function write(nextP){
  validate(nextP);const encoded=JSON.stringify(nextP);
  if(!fits(encoded)||!current())throw Error("stale-or-size");
  storage.setItem(KEY,encoded);
  // On an uncertain local result, never continue from a possibly stale in-memory copy.
  if(storage.getItem(KEY)!==encoded){blocked=true;throw Error("readback")}
  raw=encoded;profile=nextP;
 }
 // All persisted reader commands pass through the scoped policy and this transactional commit.
 const facade={setItem(key,value){if(key!==KEY)throw Error("key");write({...profile,revision:profile.revision+1,reading:JSON.parse(value)})}};
 function runReading(command,scope,...args){
  // Apply text still in the editor and the session transition under the same writer lock.
  const commit=mutate=>P.transact(facade,KEY,state,B,draft=>{
   if(sessionCommands.includes(command)&&args[1]!==undefined)draft.active.notes=args[1];
   if(["mark","bookmark","scene"].includes(command)&&args[2]!==undefined)draft.active.notes=args[2];
   return mutate(draft);
  });
  const writer=root.HSReadingPolicy.createWriter({lock,current,commit,inspect:()=>({pending:{},conflicts:{},reopened:{},receipts:{}}),registry:R,state,owner:profile.id});
  return writer.runScoped(scope,command,...args);
 }
 const gate=root.HSArqCutover.gate({current:check,reading:runReading,sync:async()=>({ok:false,code:"remote-disabled"})});
 function token(){return {raw,book:state.activeBookSlug,unit,session:state.active?JSON.stringify(state.active):null}}
 function tokenCurrent(t){return t.raw===raw&&t.book===state.activeBookSlug&&t.unit===unit&&t.session===(state.active?JSON.stringify(state.active):null)&&check()}
 function commands(){
  if(busy||!check()||!locks)return [];
  if(state.active)return state.active.paused?["resume","finish","cancel","note","mark","bookmark"]:["pause","finish","note","mark","bookmark","scene"];
  const u=R.unitById(state.activeBookSlug,unit);
  const reopen=state.books[state.activeBookSlug].recentFinishSnapshot?.chapter===u.index&&
   E.latestDone(state.done)===u.index&&E.recentlyFinished(state.done,u.index,now());
  return ["selectBook","selectUnit",...(state.done[u.index]?reopen?["note","reopen"]:["note"]:["start"])]
 }
 async function command(name,book,id,t,note,ratings){
  if(!t||!tokenCurrent(t)||!commands().includes(name)||busy){status="blocked";return false}
  const u=R.unitById(book,id);
  if(!u||(name!=="selectBook"&&book!==state.activeBookSlug)||
      (!["selectBook","selectUnit"].includes(name)&&id!==unit)||
      (name==="selectBook"&&state.active)||((name==="note"||sessionCommands.includes(name)&&note!==undefined)&&!validNote(note))){status="blocked";return false}
  if(name==="selectUnit"){unit=id;status="ready";return true}
  if(name==="selectBook"&&book===state.activeBookSlug){unit=id;return true}
  busy=true;
  try{
   let args=[u.index];
   if(name==="selectBook")args=[book];
   if(name==="note"){
    // Older clients send only the intensity string.
    if(typeof ratings==="string")ratings={intensity:ratings};
    if(ratings!==undefined){
     if(state.active)fail();
     keys(ratings,[],feedbackKeys);
     validateFeedback(ratings);
     if(ratings.intensity==="Não ouvi"){
      ratings=Object.fromEntries(feedbackKeys.map(k=>[k,k==="intensity"?"Não ouvi":"Sem avaliação"]));
     }
    }
    args=[u.index,note,{...ratings}];
   }
   if(sessionCommands.includes(name))args.push(note);
   if(["mark","bookmark","scene"].includes(name)){
    if(ratings!==undefined&&!validNote(ratings))fail();
    args.push(note,ratings);
   }
   const scope={current:()=>tokenCurrent(t)};
   const result=await gate(name==="selectBook"?"switchBook":name,scope,...args);
   if(!result.ok||!check()){status="blocked";return false}
   if(name==="selectBook")unit=next(book);
   status="ok";return true;
  }catch{status="blocked";return false}finally{busy=false}
 }
 function snapshot(){
  const selected=state.activeBookSlug,book=R.get(selected),b=state.books[selected];
  const valid=check(),choices=R.list().map(m=>{const completed=Object.keys(state.books[m.slug].done).length;return {
   id:m.slug,title:m.title,author:m.author,series:R.series(m.seriesId).title,seriesId:m.seriesId,updatedAt:stats(m.slug).latest,themeId:m.themeId,order:m.order,
   status:completed===m.unitCount?"done":completed||state.books[m.slug].active?"reading":"new",progress:Math.floor(completed/m.unitCount*100),
   totalUnits:m.unitCount,completedUnits:completed,prefix:0,confirmed:null,prepared:null,archive:[],capabilities:{reading:valid,archive:false,music:false,history:true}
  }});
  const session=b.active?{unit:R.unit(selected,b.active.chapter).id,paused:b.active.paused,elapsedMs:Math.max(0,E.elapsed(state,now()))}:null;
  return {snapshot:{version:1,books:choices,activeId:selected,sync:"local"},flow:{book:selected,unit,
   units:book.units.map(u=>({id:u.id,index:u.index,label:u.label,status:b.active?.chapter===u.index?"active":b.done[u.index]?"local":"available",narrative:false,music:false})),
   catalog:R.list().map(m=>({book:m.slug,first:next(m.slug),pending:null,conflicts:null})),session,commands:commands(),busy,status:valid?status:"blocked",connection:"offline"}};
 }
 const key=()=>state.activeBookSlug+":"+unit;
 const linked=(book=state.activeBookSlug,id=unit)=>profile.links?.[book+":"+id]||null;
 async function setLink(id,t){
  if(!locks||busy||state.active||!tokenCurrent(t))return false;
  busy=true;
  try{return await lock(()=>{
   if(!tokenCurrent(t))return false;
   const links={...profile.links};
   if(id===null)delete links[key()];else links[key()]=id;
   write({...profile,links,revision:profile.revision+1});
   return true;
  })}catch{return false}finally{busy=false}
 }
 function stats(slug){
  const b=state.books[slug],logs=Object.values(b.done);
  return {total:logs.reduce((n,r)=>n+r.musicTelemetry.readDurationMs,0),
   latest:logs.reduce((n,r)=>Math.max(n,Date.parse(r.finishedAt)),0),
   paused:b.active?.paused,chapter:b.active?.chapter};
 }
 // Same-profile gap recovery. No trust in preview counts, no changes to live sessions or credentials.
 async function recoverMissing(text){
  if(!locks||busy||!raw||!check()||state.active)fail();
  const incoming=parse(text);
  if(incoming.id!==profile.id||incoming.revision<1)fail();
  busy=true;
  try{return await lock(()=>{
   if(!current())fail();
   const draft=copy(profile),s=draft.reading;
   let added=0;
   for(const [slug,source] of Object.entries(incoming.reading.books)){
    const target=s.books[slug];
    for(const [n,r] of Object.entries(source.done)){
     if(target.done[n]||target.pendingReopens?.[n]||target.active?.chapter===+n)continue;
     target.done[n]=r;
     added++;
    }
   }
   if(!added)return 0;
   s.done=s.books[s.activeBookSlug].done;
   draft.revision++;
   write(draft);
   state=s;
   unit=next(state.activeBookSlug);
   return added;
  })}finally{busy=false}
 }
 function selectedRecord(){const u=R.unitById(state.activeBookSlug,unit);return copy(state.done[u.index]||null)}
 function history(slug=state.activeBookSlug){
  const book=R.get(slug),done=state.books[slug].done;
  return book.units.filter(u=>done[u.index]).map(u=>({id:u.id,label:u.label,record:copy(done[u.index])}));
 }
 function exportBackup(){if(!check()||busy||raw===null)throw Error("Sem snapshot persistido");return JSON.stringify(profile)}
 async function restoreBackup(input){
  if(!locks||busy||raw!==null||!check())throw Error("Destino ocupado ou indisponível");
  const parsed=parse(input);if(parsed.revision<1)fail();
  busy=true;
  try{await lock(()=>{if(raw!==null||!current())throw Error("Destino ocupado");write(parsed);blocked=true})}
  finally{busy=false}
 }
 return Object.freeze({currentSession:()=>copy(state.active),profileId:()=>profile.id,bookmark:()=>copy(state.active?.lastSpotifyProgress||null),stats,recoverMissing,linked,setLink,token,command,snapshot,selectedRecord,history,activeNote:()=>state.active?.notes??"",revision:()=>profile.revision,exportBackup,restoreBackup,canRestore:()=>raw===null&&check()&&!busy&&!!locks,
  available:()=>check()&&!!locks,hasStorage:()=>raw!==null,elapsed:()=>state.active?Math.max(0,E.elapsed(state,now())):null});
}
root.HSLegionLocal=Object.freeze({create,validate,parse,fresh,KEY,FORMAT,feedback:copy(feedback)});
})(typeof window!=="undefined"?window:globalThis);
