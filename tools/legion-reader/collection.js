// The UX contract supplies the normalized catalog and collection search.
const views={covers:"Capas",list:"Lista",shelf:"Estante"};
function preferredView(){
 const saved=localStorage.getItem("archivum-view");
 return Object.hasOwn(views,saved)?saved:"covers";
}
const filters={collection:"all",filter:"all",sort:"order"};
function selector(label,options,current,onChange){
 const input=el("select");
 input.setAttribute("aria-label",label);
 for(const [id,name] of options){
  const option=el("option","",name);option.value=id;input.append(option);
 }
 input.value=current;input.onchange=()=>onChange(input.value);
 return input;
}
function progressMeter(label,done,total){
 const meter=el("progress","progress");
 meter.max=total;meter.value=done;meter.setAttribute("aria-label",label);
 return meter;
}
function libraryView(m){
 const books=snapshot.books,completed=books.reduce((n,b)=>n+b.completedUnits,0);
 const total=books.reduce((n,b)=>n+b.totalUnits,0);
 const stats=el("div","overall");
 stats.append(el("strong","",completed+" de "+total+" unidades"),el("span","muted",Math.floor(completed*100/total)+"% da biblioteca"),
  progressMeter("Progresso geral",completed,total));
 const search=el("input","search");search.type="search";search.value=query;
 search.placeholder="Título ou autor";search.setAttribute("aria-label","Pesquisar");
 const switches=el("div","views"),tools=el("div","library-tools"),grid=el("div","books"),results=el("div","result-count muted");
 results.setAttribute("aria-live","polite");
 for(const [key,label] of Object.entries(views)){
  const button=actionButton(label,()=>{mode=key;localStorage.setItem("archivum-view",mode);fill()});
  button.dataset.mode=key;switches.append(button);
 }
 const collections=new Map(books.map(b=>[b.seriesId||b.series,b.series]));
 for(const [field,label,values] of [
  ["filter","Filtrar por progresso",[["all","Todos os livros"],["reading","Em leitura"],["new","Não iniciados"],["done","Concluídos"]]],
  ["sort","Ordenar livros",[["order","Ordem da coleção"],["title","Título"],["progress","Maior progresso"],["recent","Última conclusão"]]],
  ["collection","Coleção",[["all","Todas as coleções"],...collections]]
 ]){
  tools.append(selector(label,values,filters[field],v=>{filters[field]=v;fill()}));
 }
 const tracks=el("div");
 function fill(){
  grid.replaceChildren();tracks.replaceChildren();m.querySelector('.library-link')?.remove();
  grid.className="books "+mode;
  for(const b of switches.children)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
  const found=HSInterface.search(snapshot,{query,...filters});
  if(filters.sort==="progress")found.sort((a,b)=>b.progress-a.progress);
  results.textContent=found.length?found.length+" de "+books.length+" livros":"Nenhum livro encontrado.";
  let series;
  for(const book of found){
   if(filters.sort==="order"&&series!==book.series){
    series=book.series;grid.append(el("h2","series-title",series));
   }
   const item=card(book);
   if(mode==="shelf"){
    const spine=el("button","spine");
    const open=item.querySelector("[data-book]");
    spine.disabled=open.disabled;spine.onclick=()=>open.click();
    spine.append(numeral(book.order),el("strong","",book.title),el("span","",book.progress+"%"));
    spine.setAttribute("aria-label","Abrir "+book.title+" · "+book.progress+"%");
    item.replaceChildren(spine);
   }else if(flow.session&&flow.book!==book.id){
    item.querySelector(".info").append(el("small","muted","Finalize a leitura ativa para trocar de livro."));
   }
   grid.append(item);
  }
  if(found.some(b=>b.id===flow.book))musicShelf(tracks);
 }
 search.oninput=()=>{query=search.value;fill()};
 const options=section("Filtros e ordenação");
 options.classList.add("library-options");options.append(tools);
 const find=el("div","find");find.append(search,options);
 m.append(stats,switches,find,results,grid,tracks);fill();
}
function chapterPicker(panel,sel,b,u){
 const units=window.HSBookRegistry.get(b.id).units;
 const parts=new Map();
 for(const x of units)if(x.part>0&&!parts.has(x.part))parts.set(x.part,x.id);
 if(parts.size>1){
  const row=el("div","views parts");
  for(const [part,first] of parts){
   const tab=actionButton("Parte "+HSInterface.ordinal(part),()=>request("selectUnit",b.id,first));
   const current=units[u.index-1].part===part;
   tab.setAttribute("aria-pressed",String(current));
   tab.disabled=sel.disabled||current;row.append(tab);
  }
  panel.append(row);
 }
 const state=el("div","unit-state");
 state.append(el("span","",labels[u.status]),el("strong","",catalogLabel(b.id,u.id)));
 panel.append(sel,state);
}
function catalogLabel(book,id){
 if(reader.linked(book,id))return "Lista pessoal";
 const s=scoreFor(book,id);
 return !s?"Sem playlist":s.provisional?"Lista provisória":"Catálogo verificado";
}
function readingTools(m,b,u){
 const panel=m.querySelector(".reading-panel:has(.soundtrack)");
 if(!panel)return;
 const meter=progressMeter("Progresso em "+b.title,b.completedUnits,b.totalUnits);
 panel.querySelector(".flow-actions").before(meter);
 const nav=el("div","reader-jumps");
 for(const [title,target] of [["Notas",".feedback-form"],["Acervo",".drawer.archive"],["Curadoria",".editorial"],["Histórico",".history-panel"]]){
  const block=m.querySelector(target);
  if(!block)continue;
  const jump=actionButton(title,()=>{
   if(block.tagName==="DETAILS")block.open=true;
   block.tabIndex=-1;block.focus({preventScroll:true});block.scrollIntoView({block:"start"});
  });
  nav.append(jump);
 }
 panel.before(nav);
 // Keep the gesture and the persistent fallback together above the explanation.
 const music=panel.querySelector(".soundtrack");
 const launch=music.querySelector(".listen");
 if(launch){
  const link=music.querySelector(".spotify-link");
  music.prepend(launch,link);
 }
}
