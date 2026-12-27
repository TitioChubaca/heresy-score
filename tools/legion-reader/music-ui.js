const musicKey=()=>flow.book+":"+flow.unit;
const playlist=()=>reader.linked()||scoreFor(flow.book,flow.unit)?.id||null;
const spotifyUrl=id=>"https://open.spotify.com/playlist/"+id;
let notice="",coupled=false;
function announce(text){
 notice=text;
 const output=document.querySelector(".music-result");
 if(output)output.textContent=text;
}
const player=createPlayer(()=>musicKey()+"|"+(playlist()||"")+"|"+(flow.session?.paused?"paused":flow.session?"live":"idle"),announce);
function actionButton(text,fn){
 const b=el("button","flow-action",text);b.type="button";b.onclick=fn;return b;
}
function section(title){
 const box=el("details","drawer");box.append(el("summary","",title));return box;
}
function playlistId(raw){
 const value=raw.trim(),uri=/^spotify:playlist:([a-zA-Z0-9]{22})$/.exec(value);
 if(uri)return uri[1];
 try{
  const url=new URL(value);
  if(url.origin==="https://open.spotify.com"&&!url.username&&!url.password)
   return /^\/(?:intl-[a-z-]+\/)?playlist\/([a-zA-Z0-9]{22})\/?$/.exec(url.pathname)?.[1];
 }catch{}
 return null;
}
function linking(box){
 const edit=section("Vincular playlist desta unidade");
 const label=flow.units.find(u=>u.id===flow.unit).label;
 const field=el("input","note-input");
 field.type="url";field.placeholder="Link ou URI da playlist Spotify";field.setAttribute("aria-label",field.placeholder);
 const token=reader.token(),key=musicKey();
 async function save(value){
  if(key!==musicKey()||!edit.isConnected)return;
  if(value&&!confirm("Vincular a "+label+"? Confira a lista antes de salvar.\n"+spotifyUrl(value)))return;
  const ok=await reader.setLink(value,token);
  coupled=false;
  announce(ok?"Vínculo local atualizado.":"Não foi possível gravar. Recarregue esta página.");
  refresh();
 }
 edit.append(el("p","muted","Apenas neste perfil · "+label+". A lista original não será alterada."),field,
  actionButton("Salvar vínculo",()=>{
   const value=playlistId(field.value);
   if(value)save(value);else announce("Use uma playlist de open.spotify.com ou spotify:playlist. Links de faixa e links curtos não são aceitos.");
  }));
 if(reader.linked())edit.append(actionButton("Remover vínculo pessoal",()=>save(null)));
 if(player.connected()){
  const options=el("div","playlist-picker");
  async function browse(offset){
   options.textContent="Consultando…";
   try{
    const result=await player.lists(offset);
    options.replaceChildren();
    for(const row of result.items||[]){
     if(!/^[a-zA-Z0-9]{22}$/.test(row?.id))continue;
     options.append(actionButton(row.name+" · "+(row.owner?.display_name||row.id),()=>save(row.id)));
    }
    if(offset)options.append(actionButton("Página anterior",()=>browse(offset-20)));
    if(result.next)options.append(actionButton("Mais playlists",()=>browse(offset+20)));
    if(!options.childElementCount)options.textContent="Nenhuma lista disponível.";
   }catch{options.textContent="Não foi possível listar. Cole o link ou reconecte."}
  }
  edit.append(actionButton("Minhas playlists",()=>browse(0)),options);
 }
 box.append(edit);
}
function soundtrack(panel){
 const id=playlist(),box=el("section","soundtrack"),status=el("p","music-result",notice);
 status.setAttribute("role","status");
 box.append(el("strong","","Spotify · "+(player.connected()?"conta conectada":"externo")));
 if(id){
  externalList(box,flow.book,flow.unit,reader.linked()?{id}:scoreFor(flow.book,flow.unit));
  if(reader.linked())box.append(el("small","muted","Vínculo pessoal · confira a seleção."));
  if(player.connected()&&flow.commands.includes("start"))box.append(actionButton("Iniciar + tocar",()=>{coupled=true;request("start")}));
  if(player.connected()){
   if(flow.session?.paused&&reader.bookmark()?.playlistId===id){
    box.append(actionButton("Retomar leitura no ponto salvo",async()=>{
     if(player.isBusy()||!reader.available()||id!==playlist())return;
     const previous=coupled;
     coupled=false;
     if(!await request("resume")){coupled=previous;return}
     if(id!==playlist()||!flow.session||flow.session.paused)return;
     coupled=previous;
     refresh();
     await player.run("restore",id,null);
    }));
   }
   const destination=section("Aparelho · "+(player.preferred()?.name||"ativo no Spotify"));
   const results=el("div","playlist-picker");
   destination.append(actionButton("Consultar aparelhos",async()=>{
    try{
     const devices=await player.devices();
     results.replaceChildren();
     for(const device of devices)results.append(actionButton(device.name+(device.is_active?" · ativo":""),()=>{
      player.choose(device);destination.querySelector("summary").textContent="Aparelho · "+(player.preferred()?.name||"ativo no Spotify");
     }));
     if(!devices.length)results.textContent="Abra um player Spotify disponível.";
    }catch{results.textContent="Consulta indisponível. Verifique a autorização."}
   }),actionButton("Usar ativo",()=>{player.choose(null);destination.querySelector("summary").textContent="Aparelho · "+(player.preferred()?.name||"ativo no Spotify")}),results);
   box.append(destination);
   const controls=el("div","music-controls");
   for(const [name,op] of [["Tocar do início","start"],["Anterior","previous"],["Pausar música","pause"],["Retomar música","resume"],["Próxima","next"],["Ver player","status"]]){
    controls.append(actionButton(name,()=>player.run(op,id)));
   }
   for(const [title,delta] of [["Voltar 30 s",-30000],["Avançar 30 s",30000]])controls.append(actionButton(title,()=>player.run("seek",id,delta)));
   box.append(controls);
   if(flow.session){
    const rate=section("Avaliar faixa atual");
    for(const verdict of ["Encaixou","Faltou energia","Fora de cena"])
     rate.append(actionButton(verdict,()=>player.run("mark",id,verdict)));
    const seek=section("Retomar trilha no ponto da leitura");
    seek.append(actionButton("Guardar posição atual",()=>player.run("bookmark",id)));
    if(reader.bookmark()?.playlistId===id)seek.append(actionButton("Tocar ponto salvo",()=>player.run("restore",id,null)));
    seek.append(el("p","muted","Estimativa pelo cronômetro, sem considerar pausas do player ou ordem aleatória. O relógio de leitura não muda."));
    for(const [title,ms] of [["−30 s",-30000],["Tempo lido",0],["+30 s",30000]])
     seek.append(actionButton(title,()=>player.run("restore",id,ms)));
    const score=scoreFor(flow.book,flow.unit);
    if(!reader.linked()&&score&&score.total>score.mainRuntimeMs)
     seek.append(actionButton("Tocar final opcional",()=>player.run("restore",id,"tail")));
    box.append(seek,rate);
   }
  }
  if(player.connected()){
  const label=el("label","music-mode"),check=el("input");check.type="checkbox";
  check.checked=coupled;
  check.onchange=()=>{coupled=check.checked};
  label.append(check," Controlar o player com a leitura (iniciar, pausar, retomar e concluir)");
  box.append(label);
  }
 }else box.append(el("p","muted","Sem link verificado para esta unidade. Você pode ler sem música."));
 box.append(status);
 if(!flow.session)linking(box);
 else box.append(el("small","muted","Vínculo fixo durante a sessão. Volte aqui para controlar o cronômetro."));
 if(flow.session&&id){
  const monitor=el("p","player-observation muted");
  monitor.textContent=reader.bookmark()?.playlistId===id?"Posição salva nesta sessão.":"";
  box.append(monitor);
 }
 const settings=section("Conexão Spotify");
 if(player.connected())settings.append(actionButton("Desconectar",()=>{coupled=false;player.disconnect();refresh()}));
 else{
  const client=el("input","note-input");client.placeholder="Client ID público";client.setAttribute("aria-label",client.placeholder);
  settings.append(el("p","muted","Opcional · exige rede, Premium para controle, player ativo e aplicativo Spotify autorizado. Mantenha o servidor USB ligado durante o login. Cadastre o retorno "+player.redirect+". A conexão dura até recarregar. Nunca informe o segredo do aplicativo."),
   client,actionButton("Autorizar no Spotify",async()=>{
    const id=client.value.trim();
    const note=document.querySelector('[aria-label="Notas em andamento"]');
    if(note&&note.value!==reader.activeNote()&&!await request("note",flow.book,flow.unit,note.value))
     return announce("Salve a anotação antes de conectar.");
    if(reader.available())await player.login(id).catch(()=>announce("Não foi possível iniciar a autorização."));
   }));
 }
 box.append(settings);
 panel.append(box);
}
function musicAfter(command){
 const id=playlist();
 if(command==="cancel"){coupled=false;notice="";return}
 if(["selectBook","selectUnit"].includes(command)){
  notice="";coupled=false;return;
 }
 if(!id)return;
 if(coupled&&player.connected()&&["start","pause","resume","finish"].includes(command)){
  player.run(command==="finish"?"pause":command,id);
 }
}
async function restoreLogin(){
 const key=await player.callback();
 if(key===undefined)return;
 page="reading";
 const [unitKey]=(key||"").split("|"),[book,unit]=unitKey.split(":");
 if(book===flow.book&&unit&&flow.commands.includes("selectUnit"))await reader.command("selectUnit",book,unit,reader.token());
 if(key)announce("Spotify conectado. Escolha como controlar a música.");
 refresh();
}

// Preserve the live form, focus and scroll across Android app switches.
// Only the short, locked local commit is shared with manual commands.
let pendingObservation=null;
function watchReturn(){
 let timer;
 async function check(returning){
  if(document.hidden||page!=="reading"||!flow?.session||flow.busy||!reader.available())return;
  const node=document.querySelector(".player-observation"),id=playlist();
  if(!node||!id)return;
  if(!player.connected()||!navigator.onLine){
   if(returning)node.textContent="Leitura preservada. Confira a reprodução no Spotify.";
   return;
  }
  if(flow.session.paused&&!returning)return;
  const result=await player.observe(id);
  if(!result||!node.isConnected||document.hidden||flow.busy||playlist()!==id)return;
  node.textContent=result.text;
  const point=result.point,last=reader.bookmark();
  if(!point||flow.session.paused||pendingObservation||
     last?.playlistId===id&&last.uri===point.uri&&last.positionMs===point.positionMs)return;
  const editor=document.querySelector('[aria-label="Notas em andamento"]');
  pendingObservation=reader.command("bookmark",flow.book,flow.unit,reader.token(),point,editor?.value);
  try{
   if(!await pendingObservation){node.textContent+=" · posição não salva";return}
   if(noteDraft&&editor?.isConnected){
    noteDraft.scope=JSON.stringify([flow.book,flow.unit,true,reader.revision()]);
    if(editor.value!==reader.activeNote())editor.dispatchEvent(new Event("input"));
    else noteDraft.dirty=false;
   }
  }finally{pendingObservation=null}
 }
 function resume(){
  clearTimeout(timer);
  if(!document.hidden)timer=setTimeout(()=>check(true),250);
 }
 document.addEventListener("visibilitychange",resume);
 for(const event of ["pageshow","focus","online","offline"])addEventListener(event,resume);
 setInterval(()=>check(false),12000);
}
