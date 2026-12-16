/* Heresy Score: explicit resume of the book's own Spotify playlist at the
   reading timer, even after listening to unrelated music in Spotify.
   Never changes other audio until the reader taps the button. */
(()=>{
"use strict";
const now=document.getElementById("now");if(!now)return;
const b=document.createElement("button");b.type="button";b.className="btn primary";
b.id="hsRestoreChapterMusic";b.textContent="Retomar trilha no ponto da leitura";
b.style.cssText="margin:8px 4px 4px 0";
const info=document.createElement("div");info.className="small";
info.id="hsRestoreChapterStatus";info.setAttribute("aria-live","polite");
info.style.margin="5px 0 9px";info.textContent="Se você ouviu outras músicas, retome a trilha no tempo do cronômetro.";
const controls=document.createElement("div");controls.id="hsRestoreControls";controls.className="hs-restore-controls";
const minus=document.createElement("button"),plus=document.createElement("button");
minus.type=plus.type="button";minus.className=plus.className="btn";
minus.textContent="−30s";plus.textContent="+30s";minus.disabled=plus.disabled=true;
controls.append(b,minus,plus);now.append(controls,info);
let lastTarget=null,busy=false;
function clock(ms){const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
function mySession(){return state.activeBookSlug+"::"+state.active?.chapter+"::"+state.active?.startedAt}
function currentPlaylist(){
 const chapter=state.active?.chapter,slug=state.activeBookSlug||HSBooks.IV;
 return state.spotify.playlists?.[slug+":"+chapter]||null;
}
async function playlistTracks(id){
 // The playlist itself is authoritative: trackCache may represent other markets,
 // old playlist revisions, or a previous chapter's curated music.
 const list=[],limit=50;
 for(let offset=0;offset<500;offset+=limit){
  const page=await spotifyApi("/playlists/"+encodeURIComponent(id)+"/items?limit="+limit+"&offset="+offset);
  const items=page?.items||[];
  for(const entry of items){
   const t=entry?.item||entry?.track;
   if(t?.uri&&Number.isFinite(t.duration_ms))
    list.push({uri:t.uri,title:t.name||"",durationMs:Math.max(0,t.duration_ms)});
  }
  if(items.length<limit||!page?.next)break;
 }
 return list;
}
function locate(tracks,milliseconds){
 let left=Math.max(0,Math.floor(milliseconds));
 for(let i=0;i<tracks.length;i++){
  const duration=tracks[i].durationMs;
  if(left<duration||i===tracks.length-1)
   return {index:i,positionMs:Math.max(0,Math.min(left,Math.max(0,duration-1000))),title:tracks[i].title};
  left-=duration;
 }
 return {index:0,positionMs:0,title:tracks[0]?.title||""};
}
async function restore(delta){
 if(busy||!state.active)return;
 if(!spotifyConnected()){info.textContent="Spotify desconectado. O cronômetro pode continuar sem música.";return}
 const session=mySession(),chapter=state.active.chapter,at=elapsed();
 const sessionScope=stateScope("session"),spotifyScope=stateScope("spotify");
 const valid=()=>scopeCurrent(sessionScope)&&scopeCurrent(spotifyScope)&&mySession()===session;
 busy=true;b.disabled=minus.disabled=plus.disabled=true;b.textContent="Sincronizando...";
 try{
  let entry=currentPlaylist();
  if(!entry?.id){
   const id=await spotifySyncChapter(chapter);
   if(!valid())return;
   entry=currentPlaylist()||{id};
  }
  if(!entry?.id)throw Error("Playlist deste capítulo não encontrada");
  const tracks=await playlistTracks(entry.id);
  if(!tracks.length)throw Error("A playlist está vazia ou não informou durações");
  if(!valid())throw Error("Sessão alterada");
  // User-adjusted delta persists only within the current reading session.
  const previous=Number(state.active.musicOffsetMs)||0;
  const adjust=delta?previous+delta:previous;
  const desired=Math.max(0,at+adjust);
  let target=locate(tracks,desired),fromSaved=false;
  // Prefer an actual Spotify position captured in this playlist over the
  // approximate elapsed-time mapping. Never seek to another playlist.
  const saved=state.active.resumeFromSavedPoint?state.active.lastSpotifyProgress:null;
  if(!delta&&saved?.playlistId===entry.id&&
     typeof saved.uri==="string"&&Number.isFinite(saved.positionMs)){
   const matching=tracks.findIndex(t=>t.uri===saved.uri);
   if(matching>=0){
    target={index:matching,positionMs:Math.max(0,Math.min(
     saved.positionMs,Math.max(0,tracks[matching].durationMs-1000))),
     title:tracks[matching].title};
    fromSaved=true;
   }
  }
  const device=await spotifyResolveDevice();
  if(!device?.id)throw Error("Nenhum dispositivo Spotify ativo. Abra o aplicativo Spotify e reproduza uma faixa primeiro");
  if(!valid())throw Error("Sessão alterada");
  await spotifyApi("/me/player/play?device_id="+encodeURIComponent(device.id),{
   method:"PUT",body:JSON.stringify({
    context_uri:"spotify:playlist:"+entry.id,
    offset:{position:target.index},position_ms:target.positionMs
   })
  });
  if(!valid())return;
  const elapsedBefore=tracks.slice(0,target.index).reduce((sum,t)=>sum+t.durationMs,0);
  commitReading(d=>{
  d.active.musicOffsetMs=fromSaved?elapsedBefore+target.positionMs-at:adjust;
  d.active.resumeFromSavedPoint=false;
  d.active.musicRestoredAt=new Date().toISOString();
  d.active.musicRestoredTrack=target.index;
  d.active.musicRestoredPositionMs=target.positionMs;
  d.spotify.playlistId=entry.id;
  d.spotify.playlistUrl=entry.url||"https://open.spotify.com/playlist/"+entry.id;
  d.spotify.deviceActive=true;
  // This is a deliberate resume action. If the reading timer is paused,
  // resume it only after Spotify accepts the command.
  if(d.active.paused){
   d.active.paused=false;d.active.resumedAt=Date.now();
   d.active.pausedAt=null;
  }});
  lastTarget={session,index:target.index,positionMs:target.positionMs};
  afterSaved(()=>{renderNow();renderSpotify();refreshPlayer()});
  info.textContent="Retomada: faixa "+(target.index+1)+" aos "+clock(target.positionMs)+" · cronômetro "+clock(at)+(fromSaved?" · posição salva do Spotify.":" · posição estimada; ajuste ±30s se necessário.");
  minus.disabled=plus.disabled=false;
 }catch(e){
  info.textContent="Spotify não retomou: "+(e.message||e)+". Cronômetro preservado; use Abrir Spotify para reprodução manual.";
 }finally{busy=false;b.disabled=false;b.textContent="Retomar trilha no ponto da leitura"}
}
// Timer controls must always work, even if Spotify rejects playback APIs.
// Spotify resynchronization remains an explicit separate action.
const originalToggle=toggleSessionPause;
toggleSessionPause=async function(){
 if(!state.active)return;
 if(state.active.paused){
  if(!tryReading(d=>{d.active.paused=false;d.active.resumedAt=Date.now();d.active.pausedAt=null}))return;renderNow();
  if(spotifyConnected()){
   const scope=stateScope("session"),account=stateScope("spotify");
   const ok=await spotifyResume();
   if(!scopeCurrent(scope)||!scopeCurrent(account))return;
   if(!ok){info.textContent="Cronômetro retomado. Spotify não respondeu: abra a playlist manualmente ou use Retomar trilha.";toast("Cronômetro ativo; Spotify não confirmado");}
   else refreshPlayer();
  }
  return;
 }
 return originalToggle();
};
const pauseButton=document.getElementById("pauseBtn");
if(pauseButton)pauseButton.onclick=toggleSessionPause;
// Opening Spotify is navigation, never an API-only seek operation.
const openBtn=document.getElementById("openSpotifyBtn");
if(openBtn){
 openBtn.onclick=()=>{
  const entry=currentPlaylist();
  const url=entry?.url||(entry?.id?"https://open.spotify.com/playlist/"+entry.id:null)||state.spotify.playlistUrl||state.playlistUrl||PLAYLIST;
  window.open(url,"_blank");
 };
}
b.onclick=()=>restore(0);
minus.onclick=()=>restore(-30000);plus.onclick=()=>restore(30000);
const previousRender=renderNow;
renderNow=function(){
 previousRender();
 const active=!!state.active;
 if(openBtn)openBtn.textContent="Abrir playlist no Spotify";
 b.style.display=controls.style.display=active?"":"none";
 info.style.display=active?"":"none";
 if(!active){lastTarget=null;minus.disabled=plus.disabled=true}
};
renderNow();
window.HSResumeScore={locate,restore};
})();