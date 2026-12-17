"use strict";
const $=id=>document.getElementById(id),nonce=document.querySelector('meta[name="arq-nonce"]')?.content||location.hash.slice(1),origin=document.querySelector('meta[name="arq-parent"]')?.content||new URL(document.referrer).origin;
let snapshot=null,flow=null,seq=0,page="home",prefs=Object.create(null),mode="covers",query="";
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
function safe(raw){
 const base=HSInterface.normalize(raw);if(raw.books.length!==base.books.length)throw Error("catalog");
 const books=base.books.map((b,i)=>{const x=raw.books[i],n=b.totalUnits;const ok=v=>Number.isInteger(v)&&v>=0&&v<=n;if(!n||!ok(x.prefix)||x.confirmed!==null&&(!ok(x.confirmed)||x.confirmed<x.prefix)||x.prepared!==null&&(!ok(x.prepared)||x.prepared<x.prefix+1))throw Error("availability");
  return {...b,confirmed:x.confirmed,prefix:x.prefix,prepared:x.prepared,archive:[],capabilities:{reading:false,music:false,archive:false,history:false}}});
 return {...base,books};
}
const actions=new Set(["selectBook","selectUnit","start","pause","resume","finish","sync","verify"]);
const statuses=new Set(["available","active","local","confirmed","pending","conflict","reopened","review"]);
function safeFlow(x,base){
 if(x===null||x===undefined)return null;
 const b=base.books.find(b=>b.id===x.book);
 if(!b||!Array.isArray(x.units)||x.units.length!==b.totalUnits||!Array.isArray(x.commands)||!x.commands.every(c=>actions.has(c))||typeof x.busy!=="boolean"||!["offline","online","unverified"].includes(x.connection)||!["ready","working","ok","pending","conflict","blocked"].includes(x.status))throw Error("flow");
 const ids=new Set(),units=x.units.map((u,i)=>{if(u.index!==i+1||typeof u.id!=="string"||!/^[-a-z0-9]+$/.test(u.id)||ids.has(u.id)||typeof u.label!=="string"||u.label.length>80||!statuses.has(u.status)||typeof u.narrative!=="boolean"||typeof u.music!=="boolean")throw Error("unit");ids.add(u.id);return {id:u.id,index:u.index,label:u.label,status:u.status,narrative:u.narrative,music:u.music}});
 if(!ids.has(x.unit)||x.session&&(!ids.has(x.session.unit)||typeof x.session.paused!=="boolean"||!Number.isFinite(x.session.elapsedMs)||x.session.elapsedMs<0))throw Error("session");
 if(!Array.isArray(x.catalog)||x.catalog.length!==base.books.length||!x.catalog.every(t=>base.books.some(b=>b.id===t.book)&&typeof t.first==="string"&&/^[-a-z0-9]+$/.test(t.first)&&[t.pending,t.conflicts].every(n=>n===null||Number.isInteger(n)&&n>=0&&n<=67)))throw Error("catalog units");
 return {book:b.id,unit:x.unit,units,catalog:x.catalog.map(t=>({book:t.book,first:t.first,pending:t.pending,conflicts:t.conflicts})),session:x.session?{unit:x.session.unit,paused:x.session.paused,elapsedMs:x.session.elapsedMs}:null,commands:x.commands.slice(),busy:x.busy,status:x.status,connection:x.connection};
}
function request(command,book=flow?.book,unit=flow?.unit){
 if(!flow||flow.busy||!flow.commands.includes(command))return;
 flow={...flow,busy:true,commands:[]};render();
 parent.postMessage({type:"arq-command",nonce,seq,command,book,unit},origin);
}
function button(label,command,book,unit){const b=el("button","flow-action",label);b.type="button";b.disabled=!flow?.commands.includes(command)||flow.busy;b.dataset.command=command;b.onclick=()=>request(command,book,unit);return b}
function card(b,hero=false){
 const c=el("article",hero?"hero":"book-card"),cover=el("div","cover");cover.append(el("small","eyebrow","HORUS HERESY"),el("span","volume",HSInterface.ordinal(b.order)),el("strong","covername",b.title));c.append(cover);
 const info=el("div","info");info.append(el(hero?"h1":"h2","",b.title),el("p","muted",b.author),el("p","progressline",b.completedUnits+" / "+b.totalUnits+" unidades locais · "+b.progress+"%"));
 const bar=el("progress","progress");bar.max=100;bar.value=b.progress;bar.setAttribute("aria-label","Progresso local");info.append(bar);
 const stats=el("div","availability");for(const [a,v] of [["Sincronização",b.confirmed===null?"Não confirmada":b.confirmed+(b.confirmed===1?" registro confirmado":" registros confirmados")],["Narrativa",b.prefix+(b.prefix===1?" unidade autorizada":" unidades autorizadas")],["Música",b.prepared===null?"Não preparada":"Preparação autorizada · unidade "+b.prepared]]){const s=el("div","state");s.append(el("small","muted",a),el("strong","",v));stats.append(s)}info.append(stats);
 if(flow){const summary=flow.catalog.find(t=>t.book===b.id);info.append(el("p","muted",summary?.pending===null?"Diário não verificado":(summary?.pending??0)+" pendências · "+(summary?.conflicts??0)+" conflitos"));const open=button("Abrir livro","selectBook",b.id,flow.catalog.find(t=>t.book===b.id)?.first);open.dataset.book=b.id;open.onclick=()=>{if(b.id===flow.book){page="reading";render();return}page="reading";request("selectBook",b.id,flow.catalog.find(t=>t.book===b.id)?.first)};if(b.id===flow.book){open.disabled=false;open.textContent="Continuar leitura"}info.append(open)}
 c.append(info);return c
}
const labels={available:"Disponível para leitura",active:"Sessão ativa",local:"Concluída localmente",confirmed:"Recibo confirmado",pending:"Resultado incerto — verificar",conflict:"Conflito — revisão necessária",reopened:"Reabertura — revisão necessária",review:"Histórico sem recibo local — revisão necessária"};
function reading(m){
 const b=snapshot.books.find(x=>x.id===flow.book),u=flow.units.find(x=>x.id===flow.unit);
 m.append(el("p","eyebrow","ARQ01C3 — FLUXO SINTÉTICO"),el("h1","",b.title),el("p","note","Exercício de leitura fictício. Nenhum texto do livro ou curadoria é apresentado."));
 const panel=el("section","reading-panel"),sel=el("select","unit-picker");sel.setAttribute("aria-label","Unidade de leitura");
 for(const x of flow.units){const o=el("option","",x.label+" · "+labels[x.status]);o.value=x.id;sel.append(o)}sel.value=u.id;sel.disabled=!flow.commands.includes("selectUnit");sel.onchange=()=>request("selectUnit",flow.book,sel.value);panel.append(sel,el("h2","",u.label),el("p","flow-state",labels[u.status]));
 panel.append(el("p","muted",flow.connection==="offline"?"Offline — leitura local":flow.connection==="online"?"Conexão verificada na última consulta":"Sessão sem credencial de sincronização"));
 panel.append(el("p","muted","Local: "+b.completedUnits+" / "+b.totalUnits+" · Confirmados pelo servidor: "+(b.confirmed===null?"não verificados":b.confirmed)));
 panel.append(el("p","muted","Narrativa: "+(u.narrative?"autorizada":"bloqueada")+" · Música: "+(u.music?"preparação autorizada":"bloqueada")));
 if(flow.session){const secs=Math.floor(flow.session.elapsedMs/1000);panel.append(el("p","session-status",(flow.session.paused?"Pausada":"Em leitura")+" · "+Math.floor(secs/60)+" min "+secs%60+" s (última atualização)"))}
 const row=el("div","flow-actions");
 for(const [name,label] of [["start","Iniciar"],["pause","Pausar"],["resume","Retomar"],["finish","Concluir"],["sync","Sincronizar registro"],["verify","Verificar recibo"]])if(flow.commands.includes(name)||flow.busy&&["start","pause","resume","finish"].includes(name))row.append(button(label,name,flow.book,flow.unit));
 panel.append(row);
 const feedback=el("p","note",({ready:"",working:"Processando…",ok:"Operação concluída.",pending:"Resultado incerto. Não reenviar; verificar recibo.",conflict:"Conflito preservado. Revisão necessária.",blocked:"Operação bloqueada. Estado preservado."})[flow.status]);feedback.setAttribute("role","status");panel.append(feedback);m.append(panel);
}
function render(){const m=$("main");m.replaceChildren();$("home").setAttribute("aria-current",page==="home"?"page":"false");$("library").setAttribute("aria-current",page==="library"?"page":"false");if(!snapshot){m.append(el("p","","Sem projeção autorizada."));return}
 const books=snapshot.books,b=books.find(x=>x.id===snapshot.activeId)||HSInterface.choose(snapshot)||books[0];
 document.documentElement.dataset.theme=HSThemes.resolve(b,prefs);$("theme").value=document.documentElement.dataset.theme;
 if(page==="reading"&&flow){reading(m);return}
 m.append(el("p","eyebrow",flow?"ARQ01C3 — LABORATÓRIO FUNCIONAL":"ARQ01B2 · SOMENTE LEITURA"),el("h1","",page==="home"?"Início":"Minha biblioteca"));
 if(page==="home"){if(flow){const active=books.find(x=>x.id===flow.book);if(active)m.append(card(active,true))}else if(b)m.append(card(b,true));m.append(el("p","note",flow?"Progresso local e confirmação permanecem independentes.":"Progresso local, confirmação e autorização são estados independentes. Nenhum comando operacional conectado."))}
 else{const tools=el("div","toolbar"),search=el("input","search");search.placeholder="Pesquisar título ou autor";search.setAttribute("aria-label","Pesquisar");search.value=query;const toggle=el("button","",mode==="covers"?"Lista":"Capas");toggle.onclick=()=>{mode=mode==="covers"?"list":"covers";render()};tools.append(search,toggle);m.append(tools);const grid=el("div","books "+mode);const fill=()=>{grid.replaceChildren(...HSInterface.search(snapshot,{query}).map(b=>card(b)))};search.oninput=()=>{query=search.value;fill()};fill();m.append(grid)}
}
addEventListener("message",e=>{if(e.source!==parent||e.origin!==origin||e.data?.type!=="arq-snapshot"||e.data.nonce!==nonce||!Number.isSafeInteger(e.data.seq)||e.data.seq<=seq)return;seq=e.data.seq;try{snapshot=safe(e.data.snapshot);flow=safeFlow(e.data.flow,snapshot)}catch{snapshot=null;flow=null}render()});
$("home").onclick=()=>{page="home";render()};$("library").onclick=()=>{page="library";render()};$("theme").onchange=()=>{const b=snapshot?.books[0];prefs[HSThemes.collectionKey(b)]=$("theme").value;render()};
parent.postMessage({type:"arq-ready",nonce},origin);
