/* Portable local reading archives — export + non-destructive restore.
   Spotify credentials, cloud sync secrets, MOBI text and personal art stay OUT. */
(()=>{
"use strict";
const panel=document.querySelector('[data-view-panel="settings"]');
if(!panel)return;
const section=document.createElement("section");section.className="panel";section.id="hsBackupRestore";
section.innerHTML='<h2>Backup e recuperação dos livros</h2>'+
 '<p class="small">Exporte seus logs antes de trocar de dispositivo. A restauração só adiciona registros que ainda não existem; nunca substitui avaliações ou anotações atuais. Tokens Spotify e chaves de sincronização não entram no arquivo.</p>'+
 '<div class="actions"><button type="button" class="btn" id="hsExportLogs">Exportar backup JSON</button></div>'+
 '<label class="small" for="hsImportLogs">Selecionar backup para conferir (nenhuma alteração automática)</label>'+
 '<input id="hsImportLogs" type="file" accept=".json,application/json" style="display:block;max-width:100%;margin:9px 0">'+
 '<div class="small" id="hsImportPreview" role="status" aria-live="polite">Nenhum backup selecionado.</div>'+
 '<button type="button" class="btn" id="hsImportApply" disabled>Restaurar apenas registros ausentes</button>';
panel.append(section);
const out=section.querySelector("#hsImportPreview"),fileInput=section.querySelector("#hsImportLogs"),apply=section.querySelector("#hsImportApply");
let preview=null;
const slugMap=()=>HSBooks.unitLimits();
const goodRecord=r=>r&&typeof r==="object"&&!Array.isArray(r)&&
 (typeof r.notes==="string"||Number.isFinite(r.minutes)||typeof r.finishedAt==="string"||Array.isArray(r.trackFeedback));
// Project only known reading fields; never export arbitrary nested objects.
const clone=x=>JSON.parse(JSON.stringify(x));
const scalar=x=>x===null||typeof x==="string"||typeof x==="boolean"||Number.isFinite(x);
function fields(obj,keys){
 const result={};
 for(const k of keys.split(" "))if(Object.prototype.hasOwnProperty.call(obj||{},k)&&scalar(obj[k]))result[k]=obj[k];
 return result;
}
const track=x=>fields(x,"uri title artist verdict elapsedMs markedAt");
const progress=x=>x===null?null:fields(x,"uri positionMs capturedAt playlistId");
const feedback=x=>x.filter(v=>v&&typeof v==="object"&&!Array.isArray(v)).map(track);
const markers=x=>x.filter(v=>v&&typeof v==="object"&&!Array.isArray(v)).map(v=>{
 const r=fields(v,"kind type elapsedMs markedAt atMs createdAt at");
 if(v.track===null)r.track=null;
 else if(v.track&&typeof v.track==="object"&&!Array.isArray(v.track))r.track=fields(v.track,"uri title artist");
 return r;
});
function record(x){
 const r=fields(x,"minutes length intensity opening peak notes startedAt finishedAt cloudSynced cloudSyncedAt restoredFromBackup readingType");
 if(Array.isArray(x?.feedbackIssues))r.feedbackIssues=x.feedbackIssues.filter(v=>typeof v==="string");
 if(Array.isArray(x?.trackFeedback))r.trackFeedback=feedback(x.trackFeedback);
 if(Array.isArray(x?.sceneMarkers))r.sceneMarkers=markers(x.sceneMarkers);
 if(x?.musicTelemetry&&typeof x.musicTelemetry==="object"){
  const m=x.musicTelemetry;
  r.musicTelemetry=fields(m,"source readDurationMs auditedScoreDurationMs estimatedUnusedMs estimatedRemainingTracks lastObservedTrack sceneAccuracyVerified");
  if(m.lastSpotifyProgress!==undefined)r.musicTelemetry.lastSpotifyProgress=progress(m.lastSpotifyProgress);
 }
 return r;
}
function session(x){
 if(!x)return null;
 const r=fields(x,"chapter startedAt resumedAt elapsedMs paused pausedAt musicOffsetMs resumeFromSavedPoint");
 if(x.currentTrack!==undefined)r.currentTrack=x.currentTrack===null?null:track(x.currentTrack);
 if(x.lastSpotifyProgress!==undefined)r.lastSpotifyProgress=progress(x.lastSpotifyProgress);
 if(Array.isArray(x.trackFeedback))r.trackFeedback=feedback(x.trackFeedback);
 if(Array.isArray(x.sceneMarkers))r.sceneMarkers=markers(x.sceneMarkers);
 return r;
}
function chapterMap(x,max,project){
 return Object.fromEntries(Object.entries(x||{}).filter(([k,v])=>/^\d+$/.test(k)&&+k>=1&&+k<=max&&v&&typeof v==="object"&&!Array.isArray(v)).map(([k,v])=>[k,project(v)]));
}
function exportBooks(){
 const books={};
 for(const [slug,max] of Object.entries(slugMap())){
  const b=state.books?.[slug];if(!b)continue;
  const r=fields(b,"slug title chapterCount status");
  r.done=chapterMap(state.activeBookSlug===slug?state.done:b.done,max,record);
  r.active=session(state.activeBookSlug===slug?state.active:b.active);
  if(b.rating)r.rating=fields(b.rating,"value max unit source");
  if(b.recentFinishSnapshot){
   const s=b.recentFinishSnapshot;
   r.recentFinishSnapshot={...fields(s,"chapter book elapsedMs closedAt"),active:session(s.active)};
  }
  if(b.pendingReopens)r.pendingReopens=chapterMap(b.pendingReopens,max,v=>({...fields(v,"reopenedAt"),record:record(v.record)}));
  books[slug]=r;
 }
 return books;
}
function candidates(obj){
 if(!obj||typeof obj!=="object"||!obj.books||typeof obj.books!=="object")throw Error("O arquivo não contém um backup de livros do Heresy Score.");
 if(![3,4].includes(Number(obj.schemaVersion)))throw Error("Versão do backup não suportada; somente v3/v4.");
 const changes=[],known=slugMap();
 for(const [slug,max] of Object.entries(known)){
  const records=obj.books?.[slug]?.done||{};
  if(typeof records!=="object"||Array.isArray(records))throw Error("Registros inválidos para "+slug);
  for(const [raw,data] of Object.entries(records)){
   const n=Number(raw);
   if(!/^\d+$/.test(raw)||!Number.isInteger(n)||n<1||n>max||!goodRecord(data))
    throw Error("Registro inválido em "+slug+" / "+raw+". Nenhuma alteração feita.");
   if((state.activeBookSlug===slug?state.done?.[n]:state.books?.[slug]?.done?.[n])||state.books?.[slug]?.pendingReopens?.[n])continue;
   changes.push({slug,chapter:n,data:record(data)});
  }
 }
 return changes;
}
section.querySelector("#hsExportLogs").onclick=()=>{
 try{
  const books=exportBooks();
  const payload={schemaVersion:HSBooks.VERSION,exportVersion:"reading-backup-v2",
   exportedAt:new Date().toISOString(),books};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="heresy-score-leituras-"+new Date().toISOString().slice(0,10)+".json";
  a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  out.textContent="Backup exportado. Guarde o JSON fora do dispositivo antes de qualquer migração.";
 }catch(e){out.textContent="Não foi possível exportar: "+String(e?.message||e)}
};
fileInput.onchange=async()=>{
 apply.disabled=true;preview=null;
 const f=fileInput.files?.[0];if(!f){out.textContent="Nenhum arquivo selecionado.";return}
 try{
  if(f.size>6_000_000)throw Error("Backup maior que 6 MB. Confira a origem.");
  const parsed=JSON.parse(await f.text());
  const changes=candidates(parsed);
  preview=changes;
  const counts=Object.fromEntries(Object.keys(slugMap()).map(slug=>[slug,changes.filter(x=>x.slug===slug).length]));
  out.textContent="Prévia validada — somente registros ausentes: "+JSON.stringify(counts)+
   ". Logs existentes serão preservados. Nenhum dado foi importado ainda.";
  apply.disabled=changes.length===0;
 }catch(e){out.textContent="Backup recusado: "+String(e?.message||e)}
};
apply.onclick=()=>{
 if(!preview?.length)return;
 if(!window.confirm("Adicionar "+preview.length+" registros ausentes aos livros? Registros existentes não serão modificados."))return;
 const before={books:state.books,done:state.done,schemaVersion:state.schemaVersion};
 try{
  state.books=clone(before.books);state.done=clone(before.done);
  HSBooks.persistActive(state);
  let imported=0;
  for(const row of preview){
   const b=state.books[row.slug];
   if(!b||b.done[row.chapter]||b.pendingReopens?.[row.chapter])continue;
   const item={...row.data,cloudSynced:false,restoredFromBackup:true};
   b.done[row.chapter]=item;
   if(state.activeBookSlug===row.slug)state.done[row.chapter]=JSON.parse(JSON.stringify(item));
   imported++;
  }
  save();preview=null;apply.disabled=true;
  out.textContent=imported+" registros recuperados sem substituir os existentes. Confira Logs e sincronize quando desejar.";
 }catch(e){state.books=before.books;state.done=before.done;state.schemaVersion=before.schemaVersion;out.textContent="Falha na restauração: "+String(e?.message||e);return}
 try{render()}catch(e){out.textContent+=" Dados salvos; recarregue a tela."}
};
})();
