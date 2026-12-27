// Only the signed-off catalog projection is embedded by the builder.
function scoreFor(book,id){
 const registry=window.HSBookRegistry,u=registry.unitById(book,id);
 return u&&scores[registry.playlistKey(book,u.index)];
}
function deck(panel,book,unit){
 const nav=el("nav","unit-nav");
 nav.setAttribute("aria-label","Navegar entre os capítulos");
 const next=flow.units.find(u=>u.status==="available");
 for(const [label,id] of [["‹",flow.units[unit.index-2]?.id],["Primeiro pendente",next?.id],["›",flow.units[unit.index]?.id]]){
  const b=button(label,"selectUnit",book,id);
  if(label.length===1)b.setAttribute("aria-label",label==="‹"?"Capítulo anterior":"Próximo capítulo");
  b.disabled||=!id||id===unit.id;
  nav.append(b);
 }
 if(!flow.session)panel.append(nav);
}
function externalList(box,book,unit,score){
 const link=el("a","spotify-link","Abrir no Spotify ↗");
 link.href="https://open.spotify.com/playlist/"+score.id;
 link.target="_blank";link.rel="noopener noreferrer";
 if(score.provisional)box.append(el("strong","catalog-status",score.count+" faixas · seleção provisória"),
  el("small","muted","Sem tempos por faixa. Registre o ponto manualmente durante a leitura."));
 if(score.durations)box.append(el("strong","","Spotify · "+score.durations.length+" faixas · "+formatTime(score.total)));
 const action=flow.commands.find(c=>c==="start"||c==="resume");
 if(action&&!player.connected()){
  const launch=el("button","listen",(action==="start"?"Iniciar":"Retomar")+" e abrir Spotify ↗");
  launch.onclick=async()=>{
   if(!reader.available()||flow.book!==book||flow.unit!==unit)return;
   const saved=await request(action,book,unit);
   if(!saved||!reader.available()||flow.book!==book||flow.session?.unit!==unit||flow.session.paused)return;
   // Let Android handle the verified HTTPS link. The persistent link remains if a popup is blocked.
   const current=document.querySelector(".spotify-link");
   if(current?.href===link.href)current.click();
  };
  box.append(launch);
 }
 box.append(link);
 if(/Android/i.test(navigator.userAgent)){
  const native=el("a","android-link","Abrir no aplicativo Android ↗");
  native.href="intent://open.spotify.com/playlist/"+score.id+
   "#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url="+encodeURIComponent(link.href)+";end";
  native.rel="noopener noreferrer";native.target="_blank";
  box.append(native);
 }
 if(!player.connected())box.append(el("small","muted","Toque em Play no Spotify e volte aqui. Pausar o relógio não pausa o áudio."));
 if(flow.session&&!player.connected())manualPosition(box,score);
 if(flow.session&&score.durations){
  const tracks=score.durations.map(durationMs=>({durationMs}));
  const marker=el("strong","music-position"),adjust=el("div","time-adjust");
  let delta=0;
  const update=()=>{
   const ms=Math.max(0,reader.elapsed()+delta);
   const pos=locate(tracks,ms);
   marker.textContent=ms>=score.total?"Fim da lista":("Faixa "+(pos.index+1)+" · "+formatTime(pos.positionMs)+(ms>=score.mainRuntimeMs?" · opcional":""));
  };
  for(const [text,step] of [["−30 s",-30000],["Relógio",0],["+30 s",30000]]){
   const b=el("button","",text);
   b.onclick=()=>{delta=step?Math.max(-reader.elapsed(),Math.min(score.total-reader.elapsed(),delta+step)):0;update()};
   adjust.append(b);
  }
  marker.update=update;update();
  box.append(marker,adjust,el("small","muted","Referência manual pelo cronômetro. Os ajustes só simulam o ponto de retomada enquanto esta tela está aberta."));
 }
}
