// The host projects aggregate evidence only. Reading feedback stays in this tab.
function editorialPanel(m){
 const box=section("Curadoria e ritmo"),body=el("div","review-body");
 box.classList.add("editorial");box.append(body);m.append(box);
 const {book,unit}=flow,u=flow.units.find(x=>x.id===unit);
 const personal=reader.linked(),score=personal?null:scoreFor(book,unit);
 const key="archivum-qa-v2:"+book+":"+unit;
 let loading=false;
 function show(row){
  if(!box.isConnected||flow.book!==book||flow.unit!==unit)return;
  body.replaceChildren();
  const completed=reader.selectedRecord(),duration=completed?.musicTelemetry.readDurationMs;
  const record=completed||reader.currentSession();
  const sectionTitle=text=>body.append(el("h3","",text));
  const line=text=>body.append(el("p","muted",text));
  const metric=(title,text)=>{
   const pair=el("div","evidence");pair.append(el("span","muted",title),el("strong","",text));body.append(pair);
  };
  sectionTitle(u.label);
  metric("Spotify",catalogLabel(book,unit));
  if(personal)line("Vínculo pessoal. As evidências de catálogo não se aplicam a esta lista.");
  if(score?.durations){
   metric("Gravações conferidas",score.durations.length+" · "+formatTime(score.total));
   const trackList=section("Duração e início das faixas");
   let elapsed=0;
   for(const [i,ms] of score.durations.entries()){
    trackList.append(el("p","muted","Faixa "+(i+1)+" · "+formatTime(elapsed)+" · duração "+formatTime(ms)+(elapsed>=score.mainRuntimeMs?" · opcional":"")));
    elapsed+=ms;
   }
   body.append(trackList);
  }else if(score)line(score.count+" faixas em ordem conferida. Durações individuais pendentes.");
  const total=score?.total||(!personal&&row?.catalogMs);
  if(total&&!score)metric("Duração de referência",formatTime(total));
  sectionTitle("Ritmo da leitura");
  if(duration!=null)metric("Tempo registrado",formatTime(duration));
  else if(flow.session)metric("Tempo ao abrir",formatTime(reader.elapsed()));
  const scenarios=[];
  if(duration>0)scenarios.push([duration,"Sua leitura"]);
  for(const [ppm,ms] of row?.paces||[])scenarios.push([ms,ppm+" palavras/min"]);
  if(row?.target)scenarios.push([row.target,"Estimativa editorial"]);
  if(duration>0&&row?.paces?.length){
   const [ppm,ms]=row.paces[0];
   metric("Ritmo estimado",Math.round(ppm*ms/duration)+" palavras/min");
   line("Estimativa pela extensão da unidade e pelo relógio. Interrupções sem pausa alteram o resultado.");
  }
  if(scenarios.length){
   const balance=el("p","balance");
   function compare(value){
    const ms=Number(value);
    const delta=total-ms;
    balance.textContent=formatTime(ms)+" de leitura"+(!total?" · falta duração musical":
     delta===0?" · tempos iguais":" · "+(delta<0?"faltam ":"sobram ")+formatTime(Math.abs(delta))+" de trilha");
   }
   const first=duration||row?.paces?.[1]?.[1]||scenarios[0][0];
   const select=selector("Comparar ritmo de leitura",scenarios,String(first),compare);
   body.append(select,balance);compare(first);
  }else line("Conclua a unidade para medir seu tempo de leitura.");
  if(!personal&&row){
   sectionTitle("Revisão musical");
   if(book==="legion"&&["p1-ch01","p1-ch02"].includes(unit))
    line("Histórico editorial · faltou cobertura e houve entradas fora do ritmo. O vínculo anterior não está verificado.");
   if(row.count){
    metric("Faixas de referência",String(row.count));
    if(row.references)metric("Referências com URI",String(row.references));
    metric("Análise estrutural",row.analyzed+" de "+row.count);
    metric("Escuta integral",row.listened+" de "+row.count);
    metric("Função aprovada",row.approved+" de "+row.count);
   }
   if(row.aligned===null)line("Sem evidência suficiente para medir alinhamento e cobertura de cenas.");
   else{
    metric("Entradas no tempo",row.aligned?"Dentro da tolerância":"Revisar desvios");
    metric("Desvio máximo",row.drift+" s");
    if(row.previousDrift!=null)metric("Antes da revisão 0.19.1",row.previousDrift+" s");
    if(row.critical)metric("Marcos críticos no limite",(row.critical-row.failed)+" de "+row.critical);
    line("Comparação com tempos de catálogo. Não confirma o áudio ou a adequação dramática.");
   }
   const bible=section("Bíblia musical e leitmotifs");
   bible.append(el("p","",row.families?row.families+" famílias identificadas · "+row.recurring+" recorrentes neste livro · "+row.documented+" faixas com justificativa registrada.":"Sem famílias documentadas nesta unidade."),
    el("p","muted","Revisar a função da cena, perspectiva, ambiente, energia, passagem entre faixas e encerramento. Um motivo precisa de identidade musical e razão para voltar."));
   for(const [focus,rule] of [
    ["Identidade","Distinguir a ideia dramática do instrumento, textura ou padrão que permite reconhecê-la."],
    ["Recorrência","Conferir se cada retorno cumpre uma função nova. Repetição de faixa não prova continuidade."],
    ["Transição","Cruzar as marcas da leitura com as mudanças de energia. Conferir separadamente o pico e o final."],
    ["Escuta","Comparar dinâmica, densidade e timbre ao longo de toda a gravação. Duração por si só não demonstra encaixe."]
   ]){
    const item=section(focus);item.append(el("p","muted",rule));bible.append(item);
   }
   if(book==="legion")bible.append(el("p","muted","Bíblia de Legion pendente de validação. Verificar especialmente falta de cobertura e mudanças de intensidade."));
   body.append(bible);
   sectionTitle("Pendências");
   const issues=[];
   if(!score)issues.push("Vincular playlist verificada");
   if(!score?.durations)issues.push("Conferir gravações e tempos no Spotify");
   if(!row.aligned||!row.critical)issues.push("Revisar entradas e cobertura de cenas");
   if(!row.count||row.approved!==row.count)issues.push("Concluir escuta e revisão por função");
   if(!row.documented)issues.push("Documentar motivos e recorrências");
   line(issues.join(" · ")||"Aguardar aprovação editorial explícita.");
  }
  sectionTitle("Sua avaliação");
  if(record){
   const votes=Object.entries(ratingFields).filter(([k])=>record[k]&&record[k]!==ungraded);
   for(const [k,[label]] of votes)metric(label,record[k]);
   for(const mark of record.sceneMarkers||[])line(formatTime(mark.elapsedMs)+" · "+transitions[mark.kind]);
   for(const mark of record.trackFeedback||[])line(mark.title+" · "+mark.verdict);
   const manual=(record.notes||"").split("\n").filter(s=>s.startsWith("Spotify · Faixa "));
   for(const point of manual)line(point);
   if(!votes.length&&!record.sceneMarkers?.length&&!record.trackFeedback?.length&&!manual.length)line("Sem avaliação registrada.");
   body.append(actionButton("Ir para notas",()=>m.querySelector(".feedback-form")?.scrollIntoView()));
  }else line("Marque transições durante a leitura e avalie ao concluir.");
  if(!row&&!personal)line("Conecte o servidor local da candidata com o repositório para obter as evidências desta unidade.");
 }
 box.ontoggle=async()=>{
  if(!box.open||loading)return;
  let cached=null;
  try{cached=JSON.parse(localStorage.getItem(key))}catch{}
  show(cached);
  if(personal||cached)return;
  loading=true;
  try{
   const response=await fetch("/review/"+book+"/"+u.index,{cache:"no-store"});
   if(!response.ok)return;
   const row=await response.json();
   if(!box.isConnected||!reader.available())return;
   show(row);
   if(box.open&&document.activeElement===box)box.scrollIntoView({block:"start"});
   try{localStorage.setItem(key,JSON.stringify(row))}catch{}
  }catch{ /* Local feedback remains usable without the host. */ }
  finally{loading=false}
 };
}
