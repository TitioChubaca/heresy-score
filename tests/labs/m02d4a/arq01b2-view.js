"use strict";
const $=id=>document.getElementById(id),nonce=document.querySelector('meta[name="arq-nonce"]')?.content||location.hash.slice(1),origin=document.querySelector('meta[name="arq-parent"]')?.content||new URL(document.referrer).origin;
let snapshot=null,seq=0,page="home",prefs=Object.create(null),mode="covers",query="";
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
function safe(raw){
 const base=HSInterface.normalize(raw);if(raw.books.length!==base.books.length)throw Error("catalog");
 const books=base.books.map((b,i)=>{const x=raw.books[i],n=b.totalUnits;const ok=v=>Number.isInteger(v)&&v>=0&&v<=n;if(!n||!ok(x.prefix)||x.confirmed!==null&&(!ok(x.confirmed)||x.confirmed<x.prefix)||x.prepared!==null&&(!ok(x.prepared)||x.prepared!==x.prefix+1))throw Error("availability");
  return {...b,confirmed:x.confirmed,prefix:x.prefix,prepared:x.prepared,archive:[],capabilities:{reading:false,music:false,archive:false,history:false}}});
 return {...base,books};
}
function card(b,hero=false){
 const c=el("article",hero?"hero":"book-card"),cover=el("div","cover");cover.append(el("small","eyebrow","HORUS HERESY"),el("span","volume",HSInterface.ordinal(b.order)),el("strong","covername",b.title));c.append(cover);
 const info=el("div","info");info.append(el(hero?"h1":"h2","",b.title),el("p","muted",b.author),el("p","progressline",b.completedUnits+" / "+b.totalUnits+" unidades locais · "+b.progress+"%"));
 const bar=el("progress","progress");bar.max=100;bar.value=b.progress;bar.setAttribute("aria-label","Progresso local");info.append(bar);
 const stats=el("div","availability");for(const [a,v] of [["Sincronização",b.confirmed===null?"Não confirmada":b.confirmed+(b.confirmed===1?" registro confirmado":" registros confirmados")],["Narrativa",b.prefix+(b.prefix===1?" unidade autorizada":" unidades autorizadas")],["Música",b.prepared===null?"Não preparada":"Preparação autorizada · unidade "+b.prepared]]){const s=el("div","state");s.append(el("small","muted",a),el("strong","",v));stats.append(s)}info.append(stats);c.append(info);return c
}
function render(){const m=$("main");m.replaceChildren();$("home").setAttribute("aria-current",page==="home"?"page":"false");$("library").setAttribute("aria-current",page==="library"?"page":"false");if(!snapshot){m.append(el("p","","Sem projeção autorizada."));return}
 const books=snapshot.books,b=books.find(x=>x.id===snapshot.activeId)||HSInterface.choose(snapshot)||books[0];
 document.documentElement.dataset.theme=HSThemes.resolve(b,prefs);$("theme").value=document.documentElement.dataset.theme;
 m.append(el("p","eyebrow","ARQ01B2 · SOMENTE LEITURA"),el("h1","",page==="home"?"Início":"Minha biblioteca"));
 if(page==="home"){if(b)m.append(card(b,true));m.append(el("p","note","Progresso local, confirmação e autorização são estados independentes. Nenhum comando operacional conectado."))}
 else{const tools=el("div","toolbar"),search=el("input","search");search.placeholder="Pesquisar título ou autor";search.setAttribute("aria-label","Pesquisar");search.value=query;const toggle=el("button","",mode==="covers"?"Lista":"Capas");toggle.onclick=()=>{mode=mode==="covers"?"list":"covers";render()};tools.append(search,toggle);m.append(tools);const grid=el("div","books "+mode);const fill=()=>{grid.replaceChildren(...HSInterface.search(snapshot,{query}).map(b=>card(b)))};search.oninput=()=>{query=search.value;fill()};fill();m.append(grid)}
}
addEventListener("message",e=>{if(e.source!==parent||e.origin!==origin||e.data?.type!=="arq-snapshot"||e.data.nonce!==nonce||!Number.isSafeInteger(e.data.seq)||e.data.seq<=seq)return;seq=e.data.seq;try{snapshot=safe(e.data.snapshot)}catch{snapshot=null}render()});
$("home").onclick=()=>{page="home";render()};$("library").onclick=()=>{page="library";render()};$("theme").onchange=()=>{const b=snapshot?.books[0];prefs[HSThemes.collectionKey(b)]=$("theme").value;render()};
parent.postMessage({type:"arq-ready",nonce},origin);
