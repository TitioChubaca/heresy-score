function archivePanel(m){
 const box=section("Dramatis Personae e arquivo visual"),book=flow.book;
 box.classList.add("archive");m.append(box);
 let prefix=0;
 for(const u of flow.units){if(u.status!=="local")break;prefix++}
 const key="archivum-cards-v2:"+book;
 // A reopened chapter can lower the gate. Discard the old offline projection.
 if(reader.available()){
  try{
   const stored=localStorage.getItem(key);
   if(stored&&JSON.parse(stored).prefix!==prefix)localStorage.removeItem(key);
  }catch{try{localStorage.removeItem(key)}catch{}}
 }
 if(!prefix||!reader.available()){
  box.append(el("p","muted","Conclua as unidades em sequência desde a primeira para liberar as fichas."));
  return;
 }
 const personal=[];
 for(const row of reader.history()){
  const unit=flow.units.find(u=>u.id===row.id);
  if(!unit||unit.index>prefix)continue;
  for(const line of (row.record.notes||"").split("\n")){
   const match=/^@(.+?) \| (.+?) \| (.+)$/.exec(line);
   if(match)personal.push({kind:"Pessoal",name:match[1],role:row.label,group:match[2],unlock:unit.index,
    facts:[{ch:unit.index,text:match[3]}]});
  }
 }
 const output=el("div");
 box.append(el("p","muted","Liberado até a unidade "+prefix+" · sem antecipar lacunas de leitura."),output);
 function show(data){
  if(!reader.available()||!box.isConnected||data.book!==book||data.prefix>prefix)return;
  const search=el("input","note-input"),filter=el("select","unit-picker"),list=el("div","cards");
  search.type="search";search.placeholder="Nome, função, grupo ou fato liberado";search.setAttribute("aria-label","Buscar no arquivo");
  filter.setAttribute("aria-label","Grupo ou afiliação");
  const kind=el("select","unit-picker");
  kind.setAttribute("aria-label","Tipo de ficha");
  for(const name of ["Todas as fichas","Pessoa","Arquivo","Pessoal","Com ilustração"])kind.append(el("option","",name));
  const cards=[...personal,...data.cards].filter(c=>c.unlock>=1&&c.unlock<=prefix);
  for(const name of ["Todos os grupos",...new Set(cards.map(c=>c.group).filter(Boolean))])filter.append(el("option","",name));
  const norm=x=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function draw(){
   list.replaceChildren();
   for(const c of cards){
    if(filter.selectedIndex&&filter.value!==c.group||!norm([c.name,c.role,c.group,...c.facts.filter(f=>f.ch<=prefix).map(f=>f.text)].join(" ")).includes(norm(search.value)))continue;
    if(kind.selectedIndex&&(kind.value==="Com ilustração"?!(c.painting||c.tile&&prefix>=4):kind.value!==c.kind))continue;
    const card=el("article","history-row");
    if(c.painting||c.tile&&prefix>=4){
     const sheet=c.painting||(c.tile.startsWith("p")?data.portraits:data.places);
     if(sheet){
      const tile=el("div",c.painting?"painting":"tile "+c.tile),img=el("img");
      img.alt=c.name+" · reconstrução artística não oficial";img.src="data:image/webp;base64,"+sheet;
      tile.append(img);
      const expand=actionButton("Ampliar ilustração",()=>{
       if(!reader.available()||!card.isConnected)return;
       const modal=el("dialog","art-detail");
       modal.append(el("h2","",c.name),tile.cloneNode(true),actionButton("Fechar",()=>modal.close()));
       modal.onclose=()=>modal.remove();
       card.append(modal);modal.showModal();
      });
      card.append(tile,el("small","muted","Heresy Score · reconstrução não oficial"),expand);
     }
    }
    card.append(el("small","muted",c.kind+" · "+c.group),el("strong","",c.name),el("span","",c.role));
    for(const f of c.facts)if(f.ch<=prefix)card.append(el("p","muted",f.text));
    list.append(card);
   }
   if(!list.children.length)list.textContent="Nenhuma ficha liberada para esta busca.";
  }
  search.oninput=filter.onchange=kind.onchange=draw;output.replaceChildren(search,filter,kind,list);draw();
 }
 box.ontoggle=async()=>{
  if(!box.open)return;
  const local={book,prefix,cards:[]};
  if(book==="legion"){
   show(local);
   if(!box.querySelector(".policy"))box.append(el("p","policy muted","Livro VII · somente fichas pessoais. Adicione personagens nas notas após a leitura. Sem arte ou fichas editoriais liberadas."));
   return;
  }
  try{
   const cached=JSON.parse(localStorage.getItem(key));
   if(cached?.prefix===prefix&&cached.book===book){show(cached);return}
   output.textContent="Consultando acervo local…";
   const response=await fetch("/archive/"+book+"/"+prefix,{cache:"no-store"});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(!box.isConnected||!reader.available()||data.prefix!==prefix||data.book!==book)return;
   show(data);
   try{localStorage.setItem(key,JSON.stringify(data))}catch{box.append(el("p","muted","Sem espaço para guardar as fichas offline."))}
  }catch{
   show(local);
   output.append(el("p","muted","Conecte o servidor local para carregar este nível do acervo."));
  }
 };
}
