/* Adapter composed into the approved C4 Home/Library/view; no iframe, grants or transport. */
function refresh(){
 const data=reader.snapshot();snapshot=safe(data.snapshot);flow=safeFlow(data.flow,snapshot);render();
}
function localHistory(m){
 const r=reader.selectedRecord();
 if(r){
  const panel=el("section","reading-panel");
  const note=el("textarea","note-input");note.maxLength=4000;note.rows=4;note.value=r.notes||"";note.setAttribute("aria-label","Notas da unidade");
  const save=el("button","flow-action","Salvar notas");save.disabled=!flow.commands.includes("note");
  save.onclick=()=>request("note",flow.book,flow.unit,note.value);
  panel.append(el("h2","","Notas"),el("p","muted","Tempo medido: "+formatTime(r.musicTelemetry.readDurationMs)),note,save);
  m.append(panel);
 }
 const history=reader.history(),list=el("section","reading-panel");
 list.append(el("h2","","Histórico local"));
 if(!history.length)list.append(el("p","muted","Nenhuma unidade registrada neste livro."));
 for(const entry of history){
  const item=el("div","history-row");
  item.append(el("strong","",entry.label),el("span","muted",formatTime(entry.record.musicTelemetry.readDurationMs)+" · "+new Date(entry.record.finishedAt).toLocaleDateString("pt-BR")));
  if(entry.record.notes)item.append(el("p","history-note",entry.record.notes));
  list.append(item);
 }
 m.append(list);
}
function formatTime(ms){
 const s=Math.floor(ms/1000),p=n=>String(n).padStart(2,"0");
 return p(Math.floor(s/3600))+":"+p(Math.floor(s/60)%60)+":"+p(s%60);
}
function backupPage(m){
 m.append(el("h1","","Backup local"),el("p","note","Somente registros deste perfil experimental. Não importa backups da versão publicada. Guarde o arquivo em local privado."));
 const panel=el("section","reading-panel"),msg=el("p","note");msg.setAttribute("role","status");
 const exp=el("button","","Exportar backup");exp.disabled=!reader.available()||!reader.hasStorage();
 exp.onclick=()=>{try{
  const url=URL.createObjectURL(new Blob([reader.exportBackup()],{type:"application/json"})),a=el("a");
  a.href=url;a.download="heresy-score-legion-local-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);msg.textContent="Backup exportado.";
 }catch{msg.textContent="Exportação bloqueada. Estado preservado."}};
 const input=el("input");input.type="file";input.accept=".json,application/json";input.disabled=!reader.canRestore();input.setAttribute("aria-label","Backup local compatível");
 const restore=el("button","","Restaurar em perfil vazio");restore.disabled=!reader.canRestore();
 restore.onclick=async()=>{const f=input.files[0];if(!f||f.size>2000000){msg.textContent="Arquivo ausente ou grande demais.";return}
  if(!confirm("Restaurar este backup local completo? Nenhum dado existente será substituído."))return;
  restore.disabled=true;
  try{await reader.restoreBackup(await f.text());location.reload()}catch{msg.textContent="Restauração bloqueada. Nenhum dado existente foi sobrescrito.";restore.disabled=!reader.canRestore()}
 };
 panel.append(exp,input,restore,msg);m.append(panel);
}
function statusBanner(m){
 if(reader.available())return;
 const p=el("section","reading-panel"),reload=el("button","","Recarregar");
 reload.onclick=()=>location.reload();p.append(el("strong","","Escrita bloqueada"),el("p","note","Outra aba pode ter alterado o perfil, ou o armazenamento/lock está indisponível. Recarregue para confirmar o estado; não reenvie comandos."),reload);m.append(p);
}
