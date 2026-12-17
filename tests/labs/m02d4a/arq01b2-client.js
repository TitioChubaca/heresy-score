/* ARQ01B2 laboratory only; no runtime wiring. */
(function(){
"use strict";
const R=HSBookRegistry,B=HSBooks,P=HSPersistence,E=HSReadingEngine,C=HSArqContracts,build="__SHELL_VERSION__";
const rootKey=crypto.subtle.importKey("jwk",__ROOT_JWK__,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
const $=id=>document.getElementById(id),bytes=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const verify=async(e,key)=>{if(!e||typeof e.body!=="string"||e.body.length>131072||typeof e.signature!=="string"||e.signature.length>128||!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,bytes(e.signature),new TextEncoder().encode(e.body)))throw Error("signature");return JSON.parse(new TextDecoder().decode(bytes(e.body)))};
async function signed(e){try{const c=await verify(e.cert,await rootKey);if(c.schema!==1||c.kind!=="signer"||c.expires<=Date.now())return null;const k=await crypto.subtle.importKey("jwk",c.key,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]),v=await verify(e,k);return v.schema===1&&Number.isFinite(v.issued)&&v.issued<=Date.now()+1000&&Number.isFinite(v.expires)&&v.expires>Date.now()?v:null}catch{return null}}
const KEY="arq-b2-selection",CACHE="arq-b2-protected",lock=fn=>navigator.locks.request("arq-b2-auth",fn);
let token=null,reader=null,generation=0,blocked=false,state=null,sync=null,baseline=null,lease=null,view=null,frameNonce=null,viewSeq=0,frameReady=false,frameLoads=0,offline=false;
const channel=new BroadcastChannel("arq-b2-auth");
const read=()=>{try{return JSON.parse(localStorage.getItem(CACHE)||"null")}catch{return null}};
const epoch=()=>localStorage.getItem(KEY);
const clear=()=>{generation++;lease=null;blocked=true;try{localStorage.removeItem(CACHE)}catch{};closeView()};
function closeView(){frameReady=false;frameNonce=null;viewSeq=0;if(view){view.remove();view=null}$("overlay").hidden=true}
function invalidate(){token=null;clear();reader=null;state=null;sync=null;render()}
channel.onmessage=()=>invalidate();
addEventListener("storage",e=>{if(e.key===KEY||e.key===null)invalidate()});
const stateKey=()=> "arq-b2-reading-"+reader,journalKey=()=> "arq-b2-journal-"+reader;
function bind(owner){
 reader=C.identity(owner).readerId;const key=stateKey();state=P.load(localStorage,key,{activeBookSlug:B.IV},B);baseline=localStorage.getItem(key);
 // No legacy runtime scripts. All fixture transitions call the existing motor under this lock.
 const current=()=>localStorage.getItem(key)===baseline;
 const commit=fn=>{if(!current())throw Error("stale");const r=P.transact(localStorage,key,state,B,fn);baseline=localStorage.getItem(key);return r};
 const transport=async({operation,payload,signal})=>{const r=await fetch("/sync",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({operation,payload}),signal,redirect:"error"});return {status:r.status,data:await r.json()}};
 sync=HSConsolidatedSync.create({storage:localStorage,storageKey:journalKey(),lock:(n,fn)=>navigator.locks.request(n,fn),transport,state,registry:R,persistence:P,commit,isLocalCurrent:current,owner:()=>reader,protocol:2,newOperationId:()=>crypto.randomUUID()});
 return commit;
}
const validLease=v=>v&&v.kind==="lease"&&v.readerId===reader&&typeof v.epoch==="string"&&["e1","e2"].includes(v.editorial)&&R.list().every(b=>{const x=v.books?.[b.slug];return x&&Number.isInteger(x.prefix)&&x.prefix>=0&&x.prefix<=b.unitCount&&Number.isInteger(x.confirmed)&&x.confirmed>=x.prefix&&x.confirmed<=b.unitCount&&(x.music===null||x.music===x.prefix+1&&x.music<=b.unitCount)});
const request=async(route,data,auth=token)=>fetch(route,{method:"POST",headers:{"content-type":"application/json",...(auth?{authorization:"Bearer "+auth}:{})},body:JSON.stringify(data),cache:"no-store",redirect:"error"});
async function refresh(){
 const g=generation,selected=epoch(),prior=read();if(blocked||!reader||!selected)return false;
 if(prior&&Date.now()+1000<(prior.highWater||0)){clear();return false}
 let r;try{r=token?await request("/grant",{}):await request("/reconcile",{lease:prior?.lease},null)}catch{
  const v=await signed(prior?.lease);if(g!==generation||epoch()!==selected||blocked)return false;if(!validLease(v)){clear();render();return false}lease=v;offline=true;render();return true
 }
 if(g!==generation||epoch()!==selected||blocked)return false;
 if(!r.ok){clear();render();return false}
 const envelope=token?await r.json():prior?.lease,v=await signed(envelope);
 if(!validLease(v)||g!==generation||epoch()!==selected||blocked)return false;
 try{await lock(()=>{if(g!==generation||epoch()!==selected||blocked)throw Error("stale");const old=read();localStorage.setItem(CACHE,JSON.stringify({lease:envelope,packages:old&&old.epoch===v.epoch&&old.reader===reader&&old.editorial===v.editorial?old.packages:{},epoch:v.epoch,reader,editorial:v.editorial,highWater:Date.now()}));lease=v;offline=false})}catch{return false}
 render();return true;
}
async function connect(owner,credential){
 await lock(()=>{clear();localStorage.setItem(KEY,JSON.stringify({reader:owner,nonce:crypto.randomUUID()}));blocked=false;token=credential;bind(owner)});channel.postMessage("changed");return refresh()
}
const allows=(l,b,n,k)=>{const x=l?.books?.[b];return !!x&&(k==="music"?n<=x.prefix||n===x.music:n<=x.prefix)};
const matches=(v,l,b,n,k)=>v&&v.readerId===l.readerId&&v.epoch===l.epoch&&v.editorial===l.editorial&&v.book===b&&v.index===n&&v.unitId===R.unit(b,n)?.id&&v.kind===k&&typeof v.payload?.label==="string"&&v.payload.label.length<=200;
async function resource(book,index,kind){
 if(!R.unit(book,index)||!["music","narrative","image"].includes(kind)||!await refresh()||!allows(lease,book,index,kind))return {ok:false};
 const g=generation,selected=epoch(),l=lease,key=JSON.stringify([book,index,kind]);
 const current=()=>g===generation&&epoch()===selected&&!blocked&&lease?.epoch===l.epoch;
 const offline=async()=>{const s=read(),v=await signed(s?.packages?.[key]);return current()&&matches(v,l,book,index,kind)?{ok:true,label:v.payload.label,source:"offline"}:{ok:false}};
 if(!token)return offline();
 let r;try{r=await request("/package",{book,index,kind,epoch:l.epoch})}catch{return offline()}
 if(!current())return {ok:false};if(!r.ok){if(r.status===401||r.status===403){clear();render()}return {ok:false}}
 let env;try{env=await r.json()}catch{return {ok:false}}const v=await signed(env);
 if(!current()||!matches(v,l,book,index,kind))return {ok:false};
 try{await lock(()=>{if(!current())throw Error("stale");const s=read();if(s?.epoch!==l.epoch)throw Error("scope");s.packages[key]=env;s.highWater=Math.max(s.highWater,Date.now());localStorage.setItem(CACHE,JSON.stringify(s))})}catch{return {ok:false}}
 return {ok:true,label:v.payload.label,source:"online"};
}
function snapshot(){
 const books=R.list().map(b=>{const d=state?.books?.[b.slug]||{},done=d.done||{},count=b.units.filter(u=>done[u.index]&&!d.pendingReopens?.[u.index]).length,g=lease&&lease.expires>Date.now()&&!blocked?lease.books[b.slug]:null;
 return {id:b.slug,title:b.title,author:b.author,series:R.series(b.seriesId).title,seriesId:b.seriesId,themeId:b.themeId,order:b.order,status:count===b.unitCount?"done":count||d.active?"reading":"new",progress:Math.floor(count/b.unitCount*100),totalUnits:b.unitCount,completedUnits:count,confirmed:g?.confirmed??null,prefix:g?.prefix??0,prepared:g?.music??null,capabilities:{reading:false,music:false,history:false,archive:false},archive:[],colors:["#293c2e","#151e18"]}});
 return {version:1,books,activeId:state?.activeBookSlug||null,collectionLabel:"Heresy Score · laboratório",sync:lease?(offline?"offline":"synced"):"unverified"};
}
function send(){if(!view||!frameReady)return;view.contentWindow.postMessage({type:"arq-snapshot",nonce:frameNonce,seq:++viewSeq,snapshot:snapshot()},"*")}
function render(){$("status").textContent=reader?"Leitor sintético conectado · "+(lease?"concessão verificada":"sem concessão"):"Sem identidade";send()}
async function openView(){
 closeView();if(!state)return;const n=crypto.randomUUID();frameNonce=n;frameLoads=0;
 try{
  const [html,js,css]=await Promise.all(["/view","/view.js","/theme.css"].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error("shell");return r.text()}));
  if(frameNonce!==n||!state)return;
  if(!html.includes('<script src="/view.js" defer></script>')||js.includes("</script")||css.includes("</style"))throw Error("invalid neutral shell");
  const meta=`<meta http-equiv="Content-Security-Policy" content="connect-src 'none'; object-src 'none'; form-action 'none'"><meta name="arq-nonce" content="${n}"><meta name="arq-parent" content="${location.origin}">`;
  const body=html.replace('<link rel="stylesheet" href="/theme.css">',meta+'<style>'+css+'</style>').replace('<script src="/view.js" defer></script>','<script>'+js+'</script>');
  view=document.createElement("iframe");view.title="Home e Biblioteca experimentais";view.setAttribute("sandbox","allow-scripts");view.onload=()=>{if(++frameLoads>1)closeView()};view.srcdoc=body;$("overlay").hidden=false;$("frame").append(view);setTimeout(()=>{if(frameNonce===n&&!frameReady)closeView()},5000)
 }catch{closeView()}
}
addEventListener("message",e=>{if(view&&e.source===view.contentWindow&&e.origin==="null"&&e.data?.type==="arq-ready"&&e.data.nonce===frameNonce&&!frameReady){frameReady=true;send()}});
$("open").onclick=openView;$("close").onclick=closeView;
let commit=null;
async function testConnect(owner,credential){const ok=await connect(owner,credential);commit=bind(owner);return ok}
async function boot(){try{const o=JSON.parse(epoch()||"null");if(o?.reader){commit=bind(o.reader);blocked=false;await refresh()}}catch{clear()}render();if("serviceWorker"in navigator)await navigator.serviceWorker.register("/demo-sw.js").catch(()=>{})}
window.arq=Object.freeze({connect:testConnect,refresh,resource,openView,closeView,snapshot,build,ready:()=>frameReady,log:(n,notes)=>{commit(d=>{E.start(d,R,n,false,1000000);E.finish(d,1300000);d.done[n].notes=notes});render()},push:async(n,rev,action)=>{const r=await sync.push(n,rev,action);await refresh();return r},reopen:n=>{commit(d=>E.reopen(d,n,1400000));render()},switchBook:b=>{commit(d=>B.switchBook(d,b));render()},logout:()=>{localStorage.removeItem(KEY);channel.postMessage("logout");invalidate()},offlineReady:()=>!!lease});
setInterval(()=>{if(lease&&lease.expires<=Date.now()){clear();render()}},1000);
boot();
})();
