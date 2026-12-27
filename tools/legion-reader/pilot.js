// Preferences and tab drafts never grant archive access or advance progress.
const cursorKey="archivum-cursor",draftKey="archivum-draft";
const cursorOwner=()=>reader.hasStorage()?reader.profileId():null;
function rememberUnit(){
 try{
  localStorage.setItem(cursorKey,JSON.stringify({profile:cursorOwner(),book:flow.book,unit:flow.unit}));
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
  if(!location.search&&!flow.session&&last?.profile===cursorOwner()&&last.book===flow.book&&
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
 const verdict=selector("Avaliação da faixa",[["","Sem avaliação"],...["Encaixou","Faltou energia","Fora de cena"].map(v=>[v,v])],"",()=>{});
 const feedback=el("label","muted","Avaliação da faixa");feedback.append(verdict);
 const comment=el("input");comment.maxLength=180;comment.placeholder="Comentário opcional";
 comment.setAttribute("aria-label","Nota sobre a faixa");
 form.append(feedback,comment);
 const point=reader.activeNote().split("\n").reverse().find(s=>s.startsWith("Spotify · Faixa "));
 if(point)box.append(el("strong","manual-summary",point));
 const submit=el("button","","Salvar posição nas notas");
 form.append(submit);
 form.onsubmit=async e=>{
  e.preventDefault();
  const editor=document.querySelector(".feedback-form textarea");
  if(!editor||editor.disabled||!form.isConnected||playlist()!==score.id)return;
  const line="Spotify · Faixa "+Number(track.value)+" · "+time.value+
   [verdict.value,comment.value.trim()].filter(Boolean).map(v=>" · "+v).join("");
  const text=editor.value+(editor.value?"\n":"")+line;
  if(text.length>editor.maxLength)return announce("Sem espaço nas notas para o ponto musical.");
  editor.value=text;editor.dispatchEvent(new Event("input"));
  if(await saveEditor())announce("Posição anotada. Ajuste a reprodução no Spotify.");
 };
 drawer.append(el("p","muted","Confira a faixa na ordem da playlist e o tempo no Spotify. Esta anotação não controla o áudio."),form);
 box.append(drawer);
}

/* Explicit playlist access from the library: private Spotify playlists need not
   appear under 'Sua Biblioteca' until the user saves them in Spotify. */
let libraryMusicOpen=false;
function musicShelf(m){
 if(!flow.units?.length)return;
 const selected=flow.units.find(u=>u.id===flow.unit);
 if(!selected)return;
 if(page==="library"&&!flow.session&&flow.commands.includes("selectUnit")){
  const picker=selector("Trilhas por capítulo",flow.units.map(u=>[u.id,u.label+" · "+catalogLabel(flow.book,u.id)]),flow.unit,
   id=>{libraryMusicOpen=true;request("selectUnit",flow.book,id)});
  const access=el("div","library-spotify");
  access.append(picker);
  const id=playlist();
  if(id){
   const link=el("a","spotify-link","Abrir playlist no Spotify");
   link.href=spotifyUrl(id);link.target="_blank";link.rel="noopener noreferrer";access.append(link);
  }else access.append(el("small","muted","Sem playlist para esta unidade."));
  access.append(actionButton("Ler esta unidade",()=>{page="reading";render();scrollTo(0,0)}));
  const trigger=section("Spotify · "+window.HSBookRegistry.get(flow.book).title);
  trigger.classList.add("library-link");
  trigger.open=libraryMusicOpen;
  trigger.ontoggle=()=>{if(trigger.isConnected)libraryMusicOpen=trigger.open};
  trigger.append(access);
  $("main").querySelector(".library-link")?.remove();
  $("main").querySelector(".views").before(trigger);
 }
 const prepared=flow.units.filter(u=>u.index<=selected.index&&(reader.linked(flow.book,u.id)||scoreFor(flow.book,u.id)));
 if(!prepared.length)return;
 const panel=el("section","music-shelf reading-panel");
 panel.append(el("h2","","Trilhas de "+window.HSBookRegistry.get(flow.book).title),
  el("p","muted","Abra diretamente por aqui. Uma playlist privada pode não aparecer em Sua Biblioteca do Spotify até você salvá-la no próprio Spotify."));
 const cards=el("div","music-shelf-grid");
 for(const unit of prepared.reverse()){
  const personal=reader.linked(flow.book,unit.id),score=personal?{id:personal}:scoreFor(flow.book,unit.id);
  const card=el("div","music-shelf-item");
  card.append(el("strong","",unit.label+(unit.id===flow.unit?" · Selecionado":"")),
   el("small","muted",personal?"Lista pessoal":String(score.count||score.durations?.length||"?")+" faixas"+(score.provisional?" · Seleção provisória":"")));
  const link=el("a","spotify-link","Abrir playlist no Spotify");
  link.href=spotifyUrl(score.id);link.target="_blank";link.rel="noopener noreferrer";
  link.setAttribute("aria-label","Abrir no Spotify: "+unit.label);
  card.append(link);
  if(unit.id!==flow.unit&&flow.commands.includes("selectUnit")){
   card.append(actionButton("Abrir capítulo",async()=>{
    if(!await saveEditor())return;
    page="reading";
    await request("selectUnit",flow.book,unit.id);
   }));
  }
  cards.append(card);
 }
 panel.append(cards);m.append(panel);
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
