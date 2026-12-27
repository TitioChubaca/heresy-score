// Preferences and tab drafts never grant archive access or advance progress.
const cursorKey="archivum-cursor",draftKey="archivum-draft";
function rememberUnit(){
 try{
  localStorage.setItem(cursorKey,JSON.stringify({profile:reader.profileId(),book:flow.book,unit:flow.unit}));
  if(!noteDraft?.dirty)sessionStorage.removeItem(draftKey);
 }catch{}
}
async function saveEditor(){
 if(!noteDraft?.dirty||!document.querySelector(".feedback-form"))return true;
 const ratings=flow.session?undefined:noteDraft.ratings;
 const saved=await request("note",flow.book,flow.unit,noteDraft.notes,
  ratings?.intensity==="Não ouvi"?{intensity:"Não ouvi"}:ratings);
 if(!saved)document.querySelector(".save-state")?.replaceChildren("Falha ao salvar. A saída foi interrompida.");
 return !!saved;
}
async function setupPilot(){
 refresh();
 // Active sessions and the OAuth callback always take precedence over a cursor.
 try{
  const last=JSON.parse(localStorage.getItem(cursorKey));
  if(!location.search&&!flow.session&&last?.profile===reader.profileId()&&last.book===flow.book&&
     flow.units.some(u=>u.id===last.unit)){
   await reader.command("selectUnit",last.book,last.unit,reader.token());
   refresh();
  }
 }catch{}
 for(const [id,destination] of Object.entries({home:"home",library:"library",reader:"reading",backup:"backup"})){
  $(id).onclick=async()=>{
   if(flow.busy||!await saveEditor())return;
   page=destination;render();scrollTo(0,0);
  };
 }
 watchReturn();
 await restoreLogin();
}
function manualPosition(box,score){
 const drawer=section("Anotar posição no Spotify"),form=el("form","manual-point");
 const count=score.count||score.durations?.length||9999;
 const track=el("input"),time=el("input");
 track.type="number";track.min=1;track.max=count;track.required=true;track.inputMode="numeric";
 time.placeholder="03:15";time.pattern="[0-9]{1,3}:[0-5][0-9]";time.required=true;
 for(const [field,label] of [[track,"Número da faixa"],[time,"Minuto e segundo"]]){
  const row=el("label","muted",label);row.append(field);form.append(row);
 }
 const point=reader.activeNote().split("\n").reverse().find(s=>s.startsWith("Spotify · Faixa "));
 if(point)box.append(el("strong","manual-summary",point));
 const submit=el("button","","Salvar posição nas notas");
 form.append(submit);
 form.onsubmit=async e=>{
  e.preventDefault();
  const editor=document.querySelector(".feedback-form textarea");
  if(!editor||editor.disabled||!form.isConnected||playlist()!==score.id)return;
  const line="Spotify · Faixa "+Number(track.value)+" · "+time.value;
  const text=editor.value+(editor.value?"\n":"")+line;
  if(text.length>editor.maxLength)return announce("Sem espaço nas notas para o ponto musical.");
  editor.value=text;editor.dispatchEvent(new Event("input"));
  if(await saveEditor())announce("Posição anotada. Ajuste a reprodução no Spotify.");
 };
 drawer.append(el("p","muted","Confira a faixa na ordem da playlist e o tempo no Spotify. Esta anotação não controla o áudio."),form);
 box.append(drawer);
}
function quickChapters(m){
 if(flow.book!=="legion"||flow.session||!flow.commands.includes("selectUnit"))return;
 const box=el("section","quick-chapters"),row=el("div");
 box.append(el("h2","","Parte I · Com trilha"),row);
 for(const u of flow.units){
  if(!u.id.startsWith("p1-ch")||!scoreFor(flow.book,u.id))continue;
  const b=actionButton(u.id.slice(-2),async()=>{
   page="reading";
   await request("selectUnit",flow.book,u.id);
  });
  b.setAttribute("aria-label",u.label+" · "+labels[u.status]);
  if(u.status==="local")b.classList.add("finished");
  if(u.id===flow.unit)b.setAttribute("aria-current","step");
  row.append(b);
 }
 m.append(box);
}
