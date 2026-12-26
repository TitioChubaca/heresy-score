// Only the two playback scopes and (on request) private playlist discovery.
// Session credentials are held in memory. No account or token in the reading profile.
function createPlayer(scope,display){
 const redirect=location.origin+"/index.html",pendingKey="archivum-pkce";
 let observing=false,observationEpoch=0;
 let preferred=null,auth={},generation=0,busy=false,blockedUntil=0,deferredPause=null;
 const current=t=>generation===t.generation&&t.scope===scope()&&reader.available();
 const capture=()=>({generation,scope:scope()});
 const safeFetch=(url,options)=>fetch(url,{...options,cache:"no-store",redirect:"error",credentials:"omit"});
 const read=window.HSSpotifyRead.create({
  fetch:safeFetch,readAuth:()=>auth,writeAuth:a=>Object.assign(auth,a),
  captureAccount:()=>generation,currentAccount:t=>t===generation,
  captureReading:capture,currentReading:current,timeoutMs:9000
 });
 const verbs={seek:"PUT",play:"PUT",pause:"PUT",next:"POST",previous:"POST"};
 const commands=window.HSIntegrationContracts.createSpotify({capture,current,transport:async({operation,payload,signal})=>{
  if(!Object.hasOwn(verbs,operation)||!current(payload.context))throw Error();
  const query=new URLSearchParams({device_id:payload.device});
  if(operation==="seek")query.set("position_ms",String(payload.position));
  const response=await safeFetch("https://api.spotify.com/v1/me/player/"+operation+"?"+query,{
   method:verbs[operation],signal,headers:{Authorization:"Bearer "+auth.accessToken,"Content-Type":"application/json"},
   body:payload.body?JSON.stringify(payload.body):undefined
  });
  return {status:response.status,retryAfter:response.headers.get("Retry-After")};
 }});
 function disconnect(){
  generation++;preferred=null;read.invalidate();auth={};commands.disconnect();commands.reconnect();
  sessionStorage.removeItem(pendingKey);display("Spotify desconectado desta sessão.");
 }
 const base64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
 async function login(clientId){
  if(!/^[a-fA-F0-9]{32}$/.test(clientId))return display("Confira o Client ID público de 32 caracteres.");
  const before=capture();
  const verifier=base64(crypto.getRandomValues(new Uint8Array(48))),state=crypto.randomUUID();
  const challenge=base64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
  if(!current(before))return display("A unidade mudou. Autorize novamente.");
  sessionStorage.setItem(pendingKey,JSON.stringify({clientId,verifier,state,time:Date.now(),key:before.scope,revision:reader.revision()}));
  const params=new URLSearchParams({client_id:clientId,response_type:"code",redirect_uri:redirect,state,
   scope:"user-read-playback-state user-modify-playback-state playlist-read-private",code_challenge_method:"S256",code_challenge:challenge});
  location.assign("https://accounts.spotify.com/authorize?"+params);
 }
 async function callback(){
  const q=new URLSearchParams(location.search);
  if(!q.has("code")&&!q.has("error"))return;
  history.replaceState(null,"",redirect);
  try{
   const data=JSON.parse(sessionStorage.getItem(pendingKey));sessionStorage.removeItem(pendingKey);
   if(!data||q.getAll("state").length!==1||q.getAll("code").length!==1||!q.get("code")||q.has("error")||
      data.state!==q.get("state")||!Number.isFinite(data.time)||data.time>Date.now()||Date.now()-data.time>600000||
      data.revision!==reader.revision()||!reader.available())throw Error();
   auth.clientId=data.clientId;
   await read.token({grant_type:"authorization_code",client_id:data.clientId,code:q.get("code"),redirect_uri:redirect,code_verifier:data.verifier});
   return data.key;
  }catch{display("Autorização não concluída. Volte ao mesmo navegador e tente novamente.");return ""}
 }
 const message=status=>({401:"Autorização expirou. Reconecte.",403:"Controle recusado. Confira Premium, permissões e restrições.",404:"Abra o Spotify e ative um dispositivo.",429:"Limite do Spotify. Aguarde antes de tentar novamente."}[status]||"Sem confirmação. Verifique o Spotify antes de repetir.");
 async function lists(offset){
  return read.query("/me/playlists?limit=20&offset="+offset);
 }
 // Preserve actual playlist indices. Never skip missing, local or unavailable tracks.
 async function point(id,delta){
  const tracks=[];
  for(let offset=0;offset<1000;){
   const page=await read.query("/playlists/"+id+"/items?limit=50&offset="+offset);
   if(!page.items?.length)return null;
   for(const item of page.items){
    const track=item.item||item.track;
    if(!track?.uri?.startsWith("spotify:track:")||track.is_playable===false||!Number.isInteger(track.duration_ms)||track.duration_ms<=0)return null;
    tracks.push({uri:track.uri,title:track.name,durationMs:track.duration_ms});
   }
   if(!page.next){
    const catalog=reader.linked()?null:scoreFor(flow.book,flow.unit);
    if(catalog?.count&&(catalog.id!==id||tracks.length!==catalog.count))return null;
    const saved=reader.bookmark();
    if(delta==="tail"){
     const score=scoreFor(flow.book,flow.unit);
     if(!score||reader.linked()||score.id!==id||score.total===score.mainRuntimeMs||
        tracks.length!==score.durations.length||tracks.some((x,i)=>x.durationMs!==score.durations[i]))return null;
     return {index:tracks.length-1,positionMs:0,uri:tracks.at(-1).uri};
    }
    if(delta===null){
     if(saved?.playlistId!==id||tracks.filter(x=>x.uri===saved.uri).length!==1)return null;
     const index=tracks.findIndex(x=>x.uri===saved.uri);
     return saved.positionMs<tracks[index].durationMs?{index,positionMs:saved.positionMs,uri:saved.uri}:null;
    }
    const ms=Math.max(0,reader.elapsed()+delta);
    if(ms>=tracks.reduce((sum,x)=>sum+x.durationMs,0))return null;
    const target=locate(tracks,ms);
    return {...target,uri:tracks[target.index].uri};
   }
   offset+=page.items.length;
  }
  return null;
 }
 async function devices(){
  const result=await read.query("/me/player/devices");
  return result.devices.filter(d=>d.id&&!d.is_restricted);
 }
 function choose(device){
  if(busy)return display("Aguarde o player antes de trocar de aparelho.");
  observationEpoch++;preferred=device;
  display(device?"Destino para início · "+device.name:"Usando o aparelho ativo no Spotify.");
 }
 // Passive reads never send a command or change the timer. Reject a result if
 // a user action, account switch, device change or newer session overtook it.
 async function observe(id){
  if(observing||busy||!auth.accessToken||!id||!navigator.onLine||Date.now()<blockedUntil)return;
  const epoch=observationEpoch,t=capture(),revision=reader.revision();
  const valid=()=>epoch===observationEpoch&&current(t)&&revision===reader.revision();
  observing=true;
  try{
   const p=await read.query("/me/player");
   if(!valid())return;
   if(!p.device?.id||p.device.is_active!==true||p.device.is_restricted||p.device.is_private_session||
      preferred&&preferred.id!==p.device.id)return {text:"Player indisponível ou restrito."};
   if(p.context?.uri!=="spotify:playlist:"+id)return {text:"Outra lista ativa ou contexto indisponível."};
   if(!/^spotify:track:[A-Za-z0-9]{22}$/.test(p.item?.uri)||!Number.isSafeInteger(p.progress_ms)||
      p.progress_ms<0||!Number.isSafeInteger(p.item.duration_ms)||p.progress_ms>=p.item.duration_ms||
      typeof p.is_playing!=="boolean")return {text:"Sem posição confirmada."};
   return {text:(p.is_playing?"Tocando":"Em pausa")+" · "+(p.item.name||"Faixa")+" · "+formatTime(p.progress_ms),
    point:{uri:p.item.uri,positionMs:p.progress_ms,playlistId:id}};
  }catch(e){if(valid())return {text:message(e.status)}}
  finally{observing=false}
 }
 async function run(action,id,verdict){
  if(busy){
   if(action==="pause")deferredPause={id,t:capture()};
   return display("Player ocupado. Confira o estado ao retornar.");
  }
  if(!auth.accessToken||!id||!navigator.onLine)return display("Leitura independente. Confira conexão e vínculo com Spotify.");
  if(Date.now()<blockedUntil)return display(message(429));
  observationEpoch++;busy=true;
  const t=capture(),uri="spotify:playlist:"+id;
  display("Consultando o player…");
  try{
   const player=await read.query("/me/player");
   if(!current(t))return;
   const match=player.context?.uri===uri;
   const replaceContext=["start","restore"].includes(action);
   if(!replaceContext&&preferred&&player.device?.id!==preferred.id)
    return display("O aparelho escolhido não está ativo. Confira o Spotify Connect.");
   if(action==="bookmark"){
    if(!match||!player.item?.uri?.startsWith("spotify:track:")||!Number.isInteger(player.progress_ms))
     return display("Sem posição confirmada desta unidade.");
    return await request("bookmark",flow.book,flow.unit,{uri:player.item.uri,positionMs:player.progress_ms,playlistId:id});
   }
   if(action==="mark"){
    const item=player.item;
    if(!match||!item?.uri?.startsWith("spotify:track:"))return display("Não há faixa confirmada desta unidade.");
    return await request("mark",flow.book,flow.unit,{uri:item.uri,title:item.name,artist:(item.artists||[]).map(a=>a.name).join(", "),verdict});
   }
   if(action==="status"){
    if(!match)return display("A playlist desta unidade não está ativa.");
    return display((player.is_playing?"Tocando":"Em pausa")+" · "+(player.item?.name||"Faixa indisponível")+" · "+formatTime(player.progress_ms||0));
   }
   if(!["start","restore"].includes(action)&&!match)return display("Outra lista ou contexto ausente. Nenhum comando enviado. Use Tocar do início para selecionar esta unidade.");
   const restriction={pause:"pausing",resume:"resuming",next:"skipping_next",previous:"skipping_prev"}[action];
   if(restriction&&player.actions?.disallows?.[restriction])return display("Controle indisponível neste player.");
   if(action==="pause"&&!player.is_playing)return display("Spotify já está pausado.");
   if(action==="resume"&&player.is_playing)return display("Playlist já está tocando.");
   let device=player.device;
   if(replaceContext&&(preferred||!device)){
    const available=await devices();
    device=available.find(d=>preferred?d.id===preferred.id:d.is_active);
   }
   if(!current(t))return;
   if(!device?.id||(!device.is_active&&!(preferred&&replaceContext))||device.is_restricted)return display("Abra o Spotify no aparelho e ative um player sem restrições.");
   let position;
   if(action==="seek"){
    if(!Number.isInteger(player.progress_ms)||!Number.isInteger(player.item?.duration_ms)||!player.item.uri||
       player.actions?.disallows?.seeking||![-30000,30000].includes(verdict))
     return display("Esta faixa não permite ajuste de posição.");
    position=Math.max(0,Math.min(player.item.duration_ms-1000,player.progress_ms+verdict));
   }
   const target=action==="restore"?await point(id,verdict):null;
   if(!current(t))return;
   if(action==="restore"&&!target)return display("Posição não verificável. Confira a lista e as durações.");
   const op=["start","resume","restore"].includes(action)?"play":action;
   const body=action==="start"||target?{context_uri:uri,offset:{position:target?.index||0},position_ms:target?.positionMs||0}:null;
   const result=await commands.execute(op,{device:device.id,body,position,context:t},t.scope);
   if(!current(t))return;
   if(!result.ok){
    if(result.status===429)blockedUntil=Date.now()+(result.retryAfterMs||30000);
    return display(message(result.status));
   }
   // A 204 accepts a command. Only an independent read can confirm playback.
   await new Promise(resolve=>setTimeout(resolve,550));
   if(!current(t))return;
   const after=await read.query("/me/player");
   if(!current(t))return;
   const observed=!!after.item?.uri&&after.device?.is_active===true&&!after.device?.is_restricted&&
    (op!=="seek"||after.item?.uri===player.item.uri&&Number.isInteger(after.progress_ms)&&Math.abs(after.progress_ms-position)<3500)&&
    (!target||(after.item?.uri===target.uri&&Number.isInteger(after.progress_ms)&&Math.abs(after.progress_ms-target.positionMs)<3500))&&
    (!["next","previous"].includes(op)||!!after.item?.uri&&after.item.uri!==player.item?.uri)&&after.context?.uri===uri&&after.device?.id===device.id&&after.is_playing===(op==="seek"?player.is_playing:op!=="pause");
   if(observed&&flow.session?.paused&&action==="pause"&&after.item?.uri?.startsWith("spotify:track:")&&Number.isInteger(after.progress_ms)){
    const saved=await request("bookmark",flow.book,flow.unit,{uri:after.item.uri,positionMs:after.progress_ms,playlistId:id});
    if(!current(t))return;
    if(!saved)return display("Em pausa · posição não salva.");
   }
   display(observed?(after.is_playing?"Tocando":"Em pausa")+" · "+(after.item?.name||"Playlist da unidade")+" · "+formatTime(after.progress_ms||0):message());
  }catch(e){if(current(t))display(message(e.status))}
  finally{
   busy=false;
   const queued=deferredPause;deferredPause=null;
   if(queued&&current(queued.t))run("pause",queued.id);
  }
 }
 return {observe,devices,choose,preferred:()=>preferred,login,callback,disconnect,run,lists,redirect,connected:()=>!!auth.accessToken,isBusy:()=>busy};
}
