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
function soundtrack(panel,book,unit){
 const score=scoreFor(book,unit);
 const box=el("section","soundtrack");
 panel.append(box);
 if(!score){
  box.append(el("p","muted","Sem link verificado para esta unidade. Você pode ler sem música."));
  return;
 }
 const link=el("a","spotify-link","Abrir no Spotify ↗");
 link.href="https://open.spotify.com/playlist/"+score.id;
 link.target="_blank";link.rel="noopener noreferrer";
 box.append(el("strong","","Spotify · "+score.durations.length+" faixas · "+formatTime(score.total)));
 const action=flow.commands.find(c=>c==="start"||c==="resume");
 if(action){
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
 box.append(link,el("small","muted","Lista conferida. Toque em Play no Spotify e volte aqui. Pausar o relógio não pausa o áudio."));
 if(flow.session){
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
