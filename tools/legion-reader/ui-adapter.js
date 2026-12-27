/* Adapter composed into the approved C4 Home/Library/view; no iframe, grants or transport. */
function refresh(){
 const data=reader.snapshot();snapshot=safe(data.snapshot);flow=safeFlow(data.flow,snapshot);render();
}
const ratingFields=HSLegionLocal.feedback;
const ungraded="Sem avaliação";
let noteDraft;
function notePanel(m,r){
 const active=!!flow.session;
 // Retain text on transient storage failures without writing to a second store.
 const scope=JSON.stringify([flow.book,flow.unit,active,reader.revision()]);
 if(!noteDraft||noteDraft.scope!==scope){
  noteDraft={scope,notes:active?reader.activeNote():r.notes||"",ratings:{},dirty:false};
  try{
   const d=JSON.parse(sessionStorage.getItem(draftKey));
   if(d?.profile===reader.profileId()&&d.scope===scope&&typeof d.notes==="string"&&d.notes.length<=4000)
    noteDraft={scope,notes:d.notes,ratings:d.ratings,dirty:true};
  }catch{}
 }
 const panel=el("section","reading-panel"),note=el("textarea","note-input");
 note.maxLength=4000;note.rows=4;note.value=noteDraft.notes;
 note.setAttribute("aria-label",active?"Notas em andamento":"Notas da unidade");
 panel.classList.add("feedback-form");
 const status=el("small","save-state muted");status.setAttribute("role","status");
 if(noteDraft.dirty)status.textContent="Rascunho pendente. Salve para incluir no backup.";
 function changed(){
  noteDraft.notes=note.value;noteDraft.dirty=true;
  status.textContent="Rascunho pendente";
  try{sessionStorage.setItem(draftKey,JSON.stringify({...noteDraft,profile:reader.profileId()}))}
  catch{status.textContent="Sem espaço para rascunho. Salve antes de sair."}
 }
 note.oninput=changed;
 const save=el("button","flow-action",active?"Salvar anotação":"Salvar notas");
 save.disabled=note.disabled=!flow.commands.includes("note");
 panel.append(el("h2","",active?"Notas em andamento":"Notas e feedback"));
 if(active){
  panel.append(el("p","muted","Salve antes de sair. A anotação acompanha a sessão no backup local."));
 }else{
  panel.append(el("p","muted","Tempo medido · "+formatTime(r.musicTelemetry.readDurationMs)));
  const more=el("details"),fields=el("div","feedback-fields"),inputs={};
  more.append(el("summary","","Avaliação detalhada"),fields);
  function toggle(){
   const unheard=inputs.intensity.value==="Não ouvi";
   for(const [key,select] of Object.entries(inputs)){
    if(key==="intensity")continue;
    select.disabled=unheard||save.disabled;
   }
   if(unheard)more.open=false;
  }
  for(const [key,[label,...options]] of Object.entries(ratingFields)){
   const select=el("select","note-input");
   select.setAttribute("aria-label",label);
   for(const value of [ungraded,...options])select.append(el("option","",value));
   select.value=noteDraft.ratings[key]??r[key]??ungraded;
   select.disabled=save.disabled;
   inputs[key]=select;
   select.onchange=()=>{noteDraft.ratings[key]=select.value;changed();toggle()};
   const row=el("label","muted",label);row.append(select);
   (key==="intensity"?panel:fields).append(row);
  }
  panel.append(more);toggle();
 }
 save.onclick=()=>{
  const ratings=active?undefined:{...noteDraft.ratings};
  request("note",flow.book,flow.unit,note.value,ratings?.intensity==="Não ouvi"?{intensity:"Não ouvi"}:ratings);
 };
 panel.append(note,save,status);
 if(!active){
  const card=section("Criar ficha pessoal nas notas");
  const fields=["Personagem ou lugar","Grupo","Descrição sem spoilers"].map(label=>{
   const input=el("input","note-input");input.placeholder=label;input.setAttribute("aria-label",label);
   card.append(input);return input;
  });
  const info=el("p","muted","A ficha aparece no acervo após salvar as notas e concluir as unidades anteriores.");
  card.append(actionButton("Inserir nas notas",()=>{
   const values=fields.map(f=>f.value.trim());
   const text=(note.value?note.value+"\n":"")+"@"+values.join(" | ");
   if(values.some(v=>!v||v.includes("|"))||text.length>note.maxLength){
    info.textContent="Complete os campos sem barras verticais e respeite o limite de 4000 caracteres.";return;
   }
   note.value=text;changed();card.open=false;note.focus();
  }),info);
  panel.insertBefore(card,save);
 }
 if(flow.commands.includes("reopen"))panel.append(button("Reabrir leitura","reopen"));
 m.append(panel);
}
const transitions={"need-action":"Começou ação / música calma","need-calm":"Terminou ação / música intensa"};
function localHistory(m){
 if(flow.commands.includes("scene")){
  const drawer=section("Marcar transição musical");
  for(const [type,label] of Object.entries(transitions))drawer.append(actionButton(label,()=>request("scene",flow.book,flow.unit,type)));
  m.append(drawer);
 }
 const r=reader.selectedRecord();
 if(flow.session||r)notePanel(m,r);
 else noteDraft=undefined;
 const history=snapshot.books.flatMap(book=>reader.history(book.id).map(row=>({...row,book}))).sort((a,b)=>Date.parse(b.record.finishedAt)-Date.parse(a.record.finishedAt));
 const list=el("section","reading-panel history-panel");
 list.append(el("h2","","Histórico local"));
 m.append(list);
 if(!history.length){list.append(el("p","muted","Nenhuma unidade registrada neste livro."));return}
 list.append(el("p","history-summary"));
 const search=el("input","search history-search");search.type="search";
 search.setAttribute("aria-label","Buscar no histórico");search.placeholder="Unidade, anotação ou avaliação";
 const rows=el("div"),empty=el("p","muted","Nenhum resultado neste livro.");
 empty.hidden=true;
 const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const scope=selector("Livros do histórico",[[flow.book,"Neste livro"],["all","Toda a biblioteca"]],flow.book,()=>search.oninput());
 const entries=history.map(({label,record,id,book})=>{
  const current=book.id===flow.book;
  if(!current)label=book.title+" · "+label;
  const item=el("div","history-row");
  item.append(el("strong","",label),el("span","muted",formatTime(record.musicTelemetry.readDurationMs)+" · "+new Date(record.finishedAt).toLocaleDateString("pt-BR")));
  const ratings=Object.entries(ratingFields).filter(([k])=>record[k]&&record[k]!==ungraded)
   .map(([k,[title]])=>title+" · "+record[k]);
  if(ratings.length)item.append(el("p","muted",ratings.join(" / ")));
  for(const mark of record.sceneMarkers)item.append(el("p","muted",formatTime(mark.elapsedMs)+" · "+transitions[mark.kind]));
  for(const mark of record.trackFeedback)item.append(el("p","muted",formatTime(mark.elapsedMs)+" · "+mark.title+" · "+mark.artist+" · "+mark.verdict));
  if(current&&flow.commands.includes("selectUnit")&&id!==flow.unit)item.append(actionButton("Revisar "+label,async()=>{
   await request("selectUnit",flow.book,id);document.querySelector(".reading-panel")?.scrollIntoView();
  }));
  if(record.notes)item.append(el("p","history-note",record.notes));
  rows.append(item);
  return {item,current,record,text:normalize([book.title,label,...ratings,record.notes,...record.trackFeedback.flatMap(t=>[t.title,t.artist,t.verdict]),...record.sceneMarkers.map(t=>transitions[t.kind])].join(" "))};
 });
 search.oninput=()=>{
  const q=normalize(search.value.trim());
  const matches=entries.filter(entry=>(entry.current||scope.value==="all")&&entry.text.includes(q));
  const elapsed=matches.reduce((sum,e)=>sum+e.record.musicTelemetry.readDurationMs,0);
  list.querySelector(".history-summary").textContent=matches.length+(matches.length===1?" registro · Total ":" registros · Total ")+formatTime(elapsed)+" · Média "+formatTime(elapsed/(matches.length||1));
  empty.textContent="Nenhum registro para esta seleção.";
  rows.replaceChildren(...matches.map(e=>e.item));empty.hidden=!!matches.length;
 };
 list.append(scope,search,empty,rows);search.oninput();
}
function formatTime(ms){
 const s=Math.floor(ms/1000),p=n=>String(n).padStart(2,"0");
 return p(Math.floor(s/3600))+":"+p(Math.floor(s/60)%60)+":"+p(s%60);
}
function backupPage(m){
 m.append(el("h1","","Backup local"),el("p","note","Dados em texto aberto. Confira um backup v4. Para Archivum, restaure em perfil vazio ou recupere conclusões ausentes do mesmo perfil sem sessão ativa. Guarde o arquivo em local privado."));
 const panel=el("section","reading-panel"),msg=el("p","note");msg.setAttribute("role","status");
 const exp=el("button","","Exportar backup");exp.disabled=!reader.available()||!reader.hasStorage();
 exp.onclick=()=>{try{
  const url=URL.createObjectURL(new Blob([reader.exportBackup()],{type:"application/json"})),a=el("a");
  a.href=url;a.download="archivum-020-"+Date.now()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);msg.textContent="Download solicitado. Confira o arquivo em Downloads.";
 }catch{msg.textContent="Exportação bloqueada. Estado preservado."}};
 const input=el("input");input.type="file";input.accept=".json,application/json";input.disabled=!reader.canRestore();input.setAttribute("aria-label","Backup local compatível");
 const restore=el("button","","Restaurar em perfil vazio");restore.disabled=!reader.canRestore();
 restore.onclick=async()=>{const f=input.files[0];if(!f||f.size>2000000){msg.textContent="Arquivo ausente ou grande demais.";return}
  if(!confirm("Restaurar este backup local completo? Nenhum dado existente será substituído."))return;
  restore.disabled=true;
  try{
   await reader.restoreBackup(await f.text());
   // Do not interrupt first installation by navigating during cache population.
   if(navigator.serviceWorker&&!navigator.serviceWorker.controller){
    msg.textContent="Backup restaurado. Preparando leitura offline…";
    await Promise.race([navigator.serviceWorker.ready.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,8000))]);
   }
   location.reload();
  }catch{msg.textContent="Restauração bloqueada. Nenhum dado existente foi sobrescrito.";restore.disabled=!reader.canRestore()}
 };
 const recover=el("button","","Recuperar conclusões ausentes");
 reviewBackup(input,msg,restore,recover);
 panel.append(exp,input,restore,recover,msg);m.append(panel);
}
function statusBanner(m){
 if(reader.available())return;
 const p=el("section","reading-panel"),reload=el("button","","Recarregar");
 reload.onclick=()=>location.reload();p.append(el("strong","","Escrita bloqueada"),el("p","note","Outra aba pode ter alterado o perfil, ou o armazenamento/lock está indisponível. Recarregue para confirmar o estado; não reenvie comandos."),reload);m.append(p);
}
