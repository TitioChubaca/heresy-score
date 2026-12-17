/* ARQ01B2 laboratory only; no runtime wiring. */
(function(){
"use strict";
const R=HSBookRegistry,B=HSBooks,P=HSPersistence,E=HSReadingEngine,C=HSArqContracts,build="__SHELL_VERSION__";
const rootKey=crypto.subtle.importKey("jwk",__ROOT_JWK__,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
const $=id=>document.getElementById(id),bytes=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const verify=async(e,key)=>{if(!e||typeof e.body!=="string"||e.body.length>131072||typeof e.signature!=="string"||e.signature.length>128||!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,bytes(e.signature),new TextEncoder().encode(e.body)))throw Error("signature");return JSON.parse(new TextDecoder().decode(bytes(e.body)))};
async function signed(e){try{const c=await verify(e.cert,await rootKey);if(c.schema!==1||c.kind!=="signer"||c.expires<=Date.now())return null;const k=await crypto.subtle.importKey("jwk",c.key,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]),v=await verify(e,k);return v.schema===1&&Number.isFinite(v.issued)&&v.issued<=Date.now()+1000&&Number.isFinite(v.expires)&&v.expires>Date.now()?v:null}catch{return null}}
const KEY="arq-b2-selection",CACHE="arq-b2-protected",lock=fn=>navigator.locks.request("arq-b2-auth",fn);
let scopedSync=null,uiUnit=null,uiBusy=false,uiStatus="ready",uiSerial=0;
let connectAttempt=0,writerLease=null,profile=null,profileStore=null,writer=null,music=null,token=null,reader=null,generation=0,blocked=false,state=null,sync=null,baseline=null,lease=null,view=null,frameNonce=null,viewSeq=0,frameReady=false,frameLoads=0,offline=false;
const channel=new BroadcastChannel("arq-b2-auth");
const read=()=>{try{return JSON.parse(localStorage.getItem(CACHE)||"null")}catch{return null}};
const epoch=()=>localStorage.getItem(KEY);
const clear=()=>{generation++;lease=null;blocked=true;try{localStorage.removeItem(CACHE)}catch{};closeView()};
function closeView(){uiSerial++;uiBusy=false;uiUnit=null;uiStatus="ready";frameReady=false;frameNonce=null;viewSeq=0;if(view){view.remove();view=null}$("overlay").hidden=true}
function invalidate(){connectAttempt++;if(writerLease){writerLease.release();writerLease=null}token=null;clear();reader=null;state=null;sync=null;scopedSync=null;writer=null;music=null;profile=null;profileStore=null;render()}
channel.onmessage=()=>invalidate();
addEventListener("storage",e=>{if(e.key===KEY||e.key===null)invalidate()});
const stateKey=()=> "arq-b2-reading-"+reader,journalKey=()=> "arq-b2-journal-"+reader;
async function acquireWriter(owner){
 if(writerLease?.held&&writerLease.owner===owner)return writerLease;
 if(writerLease){writerLease.release();writerLease=null}
 return new Promise(resolve=>{
  navigator.locks.request("arq-c1-writer:"+owner,{ifAvailable:true},lock=>{
   if(!lock){resolve(null);return}
   let end;const hold=new Promise(r=>{end=r});
   const lease={owner,held:true,release:()=>{lease.held=false;end()}};
   writerLease=lease;resolve(lease);return hold;
  }).catch(()=>resolve(null))
 });
}
async function bind(owner){
 reader=C.identity(owner).readerId;const key=stateKey(),pr=HSArqRuntime.profile(localStorage,owner),leaseWriter=await acquireWriter(owner),id=leaseWriter?pr.open():pr.inspect()?.id;if(!id)throw Error("writer unavailable");const storage=pr.adapter(id);profile=pr;profileStore=storage;
 state=P.load(storage,key,{activeBookSlug:B.IV},B);baseline=storage.getItem(key);
 // No legacy runtime scripts. All fixture transitions call the existing motor under this lock.
 const boundState=state,selected=epoch(),boundOwner=reader,boundToken=token;let stamp=baseline;
 const current=()=>!!leaseWriter?.held&&writerLease===leaseWriter&&state===boundState&&reader===boundOwner&&epoch()===selected&&profile===pr&&pr.selected()===id&&storage.getItem(key)===stamp;
 const commit=fn=>{if(!current())throw Error("stale");const r=P.transact(storage,key,boundState,B,fn);stamp=baseline=storage.getItem(key);return r};
 const transport=async({operation,payload,signal})=>{const r=await fetch("/sync",{method:"POST",headers:{authorization:"Bearer "+boundToken,"content-type":"application/json"},body:JSON.stringify({operation,payload}),signal,redirect:"error"});return {status:r.status,data:await r.json()}};
 if(!leaseWriter){sync=null;scopedSync=null;writer=null;music=null;return null}
 // Capture UI scope at the synchronous lock dispatch, then check it inside the existing lock.
 // An already-dispatched CAS is not cancelled by closing the view; its durable intent remains authoritative.
 let dispatchScope=null;
 sync=HSConsolidatedSync.create({storage,storageKey:journalKey(),lock:(n,fn)=>{const guard=dispatchScope;return navigator.locks.request(n,()=>guard&&!guard()?{ok:false,code:"stale-ui"}:fn())},transport,state,registry:R,persistence:P,commit,isLocalCurrent:current,owner:()=>current()?boundOwner:null,protocol:2,newOperationId:()=>crypto.randomUUID()});
 const boundSync=sync;
 scopedSync=(guard,name,...args)=>{if(!guard()||!["push","verify"].includes(name))return Promise.resolve({ok:false,code:"stale-ui"});dispatchScope=guard;try{return boundSync[name](...args)}finally{dispatchScope=null}};
 writer=HSArqLabPolicy.createWriter({lock:fn=>navigator.locks.request("hs-sync:"+journalKey(),fn),current,commit,inspect:sync.inspectJournal,registry:R,state:boundState,owner:boundOwner});
 music=Object.freeze({owner:boundOwner,selected,credential:boundToken,storage});
 return commit;
}
const validLease=(v,expected=reader)=>v&&v.kind==="lease"&&v.readerId===expected&&typeof v.epoch==="string"&&["e1","e2"].includes(v.editorial)&&R.list().every(b=>{const x=v.books?.[b.slug];return x&&Number.isInteger(x.prefix)&&x.prefix>=0&&x.prefix<=b.unitCount&&Number.isInteger(x.confirmed)&&x.confirmed>=x.prefix&&x.confirmed<=b.unitCount&&(x.music===null||x.music===x.prefix+1&&x.music<=b.unitCount)});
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
 // Validate the credential-to-reader binding before selecting or opening a local profile.
 const attempt=++connectAttempt,selection=epoch();const proof=await request("/grant",{},credential);if(!proof.ok||!validLease(await signed(await proof.json()),owner)||attempt!==connectAttempt||epoch()!==selection)return false;
 await lock(async()=>{if(attempt!==connectAttempt||epoch()!==selection)throw Error("stale login");clear();localStorage.setItem(KEY,JSON.stringify({reader:owner,nonce:crypto.randomUUID()}));blocked=false;token=credential;await navigator.locks.request("arq-c1-profile:"+owner,()=>bind(owner))});channel.postMessage("changed");return refresh()
}
const allows=(l,b,n,k)=>{const x=l?.books?.[b];const pending=Object.keys(state?.books?.[b]?.pendingReopens||{}).map(Number);const cap=pending.length?Math.min(...pending)-1:Infinity;return !!x&&(k==="music"?n<=x.prefix||n===x.music:n<=Math.min(x.prefix,cap))};
const matches=(v,l,b,n,k)=>v&&v.readerId===l.readerId&&v.epoch===l.epoch&&v.editorial===l.editorial&&v.book===b&&v.index===n&&v.unitId===R.unit(b,n)?.id&&v.kind===k&&typeof v.payload?.label==="string"&&v.payload.label.length<=200;
async function resource(book,index,kind){
 if(!R.unit(book,index)||!["music","narrative","image"].includes(kind)||!await refresh()||!allows(lease,book,index,kind))return {ok:false};
 const g=generation,selected=epoch(),l=lease,key=JSON.stringify([book,index,kind]);
 const current=()=>g===generation&&epoch()===selected&&!blocked&&lease?.epoch===l.epoch&&allows(lease,book,index,kind);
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
 return {id:b.slug,title:b.title,author:b.author,series:R.series(b.seriesId).title,seriesId:b.seriesId,themeId:b.themeId,order:b.order,status:count===b.unitCount?"done":count||d.active?"reading":"new",progress:Math.floor(count/b.unitCount*100),totalUnits:b.unitCount,completedUnits:count,confirmed:g?.confirmed??null,prefix:Math.min(g?.prefix??0,...Object.keys(d.pendingReopens||{}).map(n=>Number(n)-1)),prepared:g?.music??null,capabilities:{reading:false,music:false,history:false,archive:false},archive:[],colors:["#293c2e","#151e18"]}});
 return {version:1,books,activeId:state?.activeBookSlug||null,collectionLabel:"Heresy Score · laboratório",sync:lease?(offline?"offline":"synced"):"unverified"};
}
// Build 1 is deliberately passive; build 2 adds the bounded C3 reading flow.
function uiProjection(){
 if(build!=="2"||!state||!reader||!epoch())return null;
 const b=R.get(state.activeBookSlug),d=state.books[b.slug],j=sync?sync.inspectJournal():null;
 const enabled=!!writerLease?.held&&!!writer&&!!j&&profile?.inspect()&&JSON.parse(epoch()).reader===reader;
 const a=state.active,n=a?.chapter??(R.unit(b.slug,uiUnit)?uiUnit:b.units.find(u=>!d.done[u.index]&&!d.pendingReopens?.[u.index])?.index??b.unitCount);
 const units=b.units.map(u=>{const k=JSON.stringify([reader,b.slug,u.index]),r=d.done[u.index],conflict=!!j?.conflicts[k],pending=!!j?.pending[k],suspended=!!d.pendingReopens?.[u.index]||!!j?.reopened[k];
  const status=conflict?"conflict":suspended?"reopened":pending?"pending":r?.cloudSynced===true&&j?.receipts[k]?"confirmed":r&&(r.cloudSynced===true||j?.receipts[k])?"review":r?"local":a?.chapter===u.index?"active":"available";
  return {id:u.id,index:u.index,label:u.label,status,narrative:!!lease&&lease.expires>Date.now()&&!blocked&&allows(lease,b.slug,u.index,"narrative"),music:!!lease&&lease.expires>Date.now()&&!blocked&&allows(lease,b.slug,u.index,"music")};
 });
 const u=units[n-1],commands=[];
 if(enabled&&!uiBusy){
  if(!a){commands.push("selectBook","selectUnit");if(u.status==="available")commands.push("start");if(token&&!offline&&u.status==="local")commands.push("sync");if(token&&!offline&&u.status==="pending")commands.push("verify")}
  else if(u.status==="active"){commands.push(a.paused?"resume":"pause","finish")}
 }
 return {book:b.slug,unit:u.id,units,catalog:R.list().map(x=>({book:x.slug,first:x.units[0].id,pending:j?x.units.filter(u=>j.pending[JSON.stringify([reader,x.slug,u.index])]).length:null,conflicts:j?x.units.filter(u=>j.conflicts[JSON.stringify([reader,x.slug,u.index])]).length:null})),session:a?{unit:R.unit(b.slug,a.chapter).id,paused:!!a.paused,elapsedMs:Math.max(0,E.elapsed(state))}:null,commands,busy:uiBusy,status:uiStatus,connection:offline?"offline":token?"online":"unverified"};
}
function send(){if(!view||!frameReady)return;let flow=null;try{flow=uiProjection()}catch{}view.contentWindow.postMessage({type:"arq-snapshot",nonce:frameNonce,seq:++viewSeq,snapshot:snapshot(),flow},"*")}
async function uiRequest(e){
 const m=e.data;if(build!=="2"||!frameReady||uiBusy||!m||Object.keys(m).sort().join(",")!=="book,command,nonce,seq,type,unit"||typeof m.seq!=="number"||typeof m.book!=="string"||typeof m.unit!=="string")return;
 if(m.seq!==viewSeq){send();return}
 let f;try{f=uiProjection()}catch{return}if(!f||!f.commands.includes(m.command)){send();return}
 const target=R.get(m.book),u=R.unitById(m.book,m.unit);if(!target||!u){send();return}
 if(m.command!=="selectBook"&&(m.book!==f.book||m.command!=="selectUnit"&&m.unit!==f.unit)){send();return}
 if(m.command==="selectBook"&&u.index!==1){send();return}
 const owner=reader,selected=epoch(),pr=profile,w=writer,l=writerLease,frame=frameNonce,serial=++uiSerial,oldBook=state.activeBookSlug;
 const active=()=>JSON.stringify(state?.active||null),session=active();
 const context=()=>uiSerial===serial&&frameNonce===frame&&reader===owner&&epoch()===selected&&profile===pr&&writer===w&&writerLease===l&&!!l?.held;
 const scope=()=>context()&&state?.activeBookSlug===oldBook&&active()===session;
 uiBusy=true;uiStatus="working";send();
 let result={ok:false};
 try{
  if(!scope())throw Error("stale");
  const scoped=HSArqCutover.gate({current:scope,reading:(name,...args)=>w.runScoped({current:scope},name,...args),sync:async(name,...args)=>{const r=await scopedSync(scope,name,...args);if(context())await refresh();return r}});
  if(m.command==="selectUnit"){uiUnit=u.index;result={ok:true}}
  else if(m.command==="selectBook"){result=await scoped("switchBook",target.slug);if(result.ok&&context())uiUnit=null}
  else if(m.command==="sync"||m.command==="verify"){result=await scoped(m.command==="sync"?"push":"verify",...(m.command==="sync"?[u.index,null]:[u.index]))}
  else {uiUnit=u.index;result=await scoped(m.command,...(m.command==="start"?[u.index]:[]))}
 }catch{}
 if(!context())return;
 if(["sync","verify"].includes(m.command)&&!scope()){uiBusy=false;uiStatus="blocked";send();return}
 uiStatus=result.ok?"ok":result.code==="conflict"?"conflict":result.outcomeUnknown||result.pending?"pending":"blocked";
 uiBusy=false;send();
}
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
addEventListener("message",e=>{if(!view||e.source!==view.contentWindow||e.origin!=="null"||e.data?.nonce!==frameNonce)return;
 if(e.data.type==="arq-ready"&&!frameReady){frameReady=true;send()}
 else if(e.data.type==="arq-command")void uiRequest(e)
});
$("open").onclick=openView;$("close").onclick=closeView;
let commit=null;
async function testConnect(owner,credential){try{return await connect(owner,credential)}catch{invalidate();return false}}
async function boot(){try{const o=JSON.parse(epoch()||"null");if(o?.reader){if(!HSArqRuntime.profile(localStorage,o.reader).inspect())throw Error("recovery required");commit=await navigator.locks.request("arq-c1-profile:"+o.reader,()=>bind(o.reader));blocked=false;await refresh()}}catch{invalidate()}render();if("serviceWorker"in navigator)await navigator.serviceWorker.register("/demo-sw.js").catch(()=>{})}
async function command(name,...args){
 const w=writer,s=sync,l=writerLease,owner=reader,selection=epoch(),pr=profile;
 const current=()=>!!l?.held&&writerLease===l&&reader===owner&&epoch()===selection&&profile===pr&&!!pr?.inspect();
 try{
  const run=HSArqCutover.gate({current,reading:(n,...a)=>w.run(n,...a),sync:async(n,...a)=>{const result=await s[n](...a);if(current())await refresh();return result}});
  const result=await run(name,...args);render();return result;
 }catch{return {ok:false,code:"writer-blocked"}}
}
const write=(name,...args)=>command(name,...args);
async function musical(operation,unit,details={},verification=false){
 const m=music,book=state?.activeBookSlug,g=generation,selected=epoch();
 if(!m?.credential||!R.unit(book,unit)||!await refresh()||!allows(lease,book,unit,"music"))return {ok:false,code:"music-not-authorized"};
 if(g!==generation||selected!==epoch()||m!==music||state?.activeBookSlug!==book)return {ok:false,code:"stale"};
 const ctx=()=>JSON.stringify([generation,epoch(),reader,state?.activeBookSlug,state?.active?.chapter,lease?.epoch]);
 const baseline=ctx(),current=t=>ctx()===t&&t===baseline&&g===generation&&selected===epoch()&&m===music;
 const accountId=m.owner==="synthetic-a"?"MockA":"MockB",key="arq-b3-music-"+m.owner;
 const keys={createPlaylist:["name"],replaceItems:["playlistId","uris"],renamePlaylist:["playlistId","name"],play:["playlistId","positionMs"],pause:[],next:[],previous:[]}[operation];
 if(!keys||!details||!Object.keys(details).every(k=>keys.includes(k)))return {ok:false,code:"music-payload"};
 if(keys.includes("name")&&!verification&&(typeof details.name!=="string"||!details.name.startsWith("Synthetic ")||details.name.length>100))return {ok:false,code:"music-payload"};
 const p={accountId,book,unit,deviceId:"MockDevice",...details,commandId:crypto.randomUUID().replaceAll("-","")};
 // No caller-controlled account/book/unit/device scope.
 if(p.accountId!==accountId||p.book!==book||p.unit!==unit||p.deviceId!=="MockDevice")return {ok:false,code:"music-scope"};
 try{return await navigator.locks.request("arq-b3-music:"+m.owner,async()=>{
  if(!current(baseline))return {ok:false,code:"stale"};
  const requestMusic=async(route,payload,signal)=>{const r=await fetch(route,{method:"POST",headers:{authorization:"Bearer "+m.credential,"content-type":"application/json"},body:JSON.stringify(payload),signal,redirect:"error"});return {status:r.status,data:await r.json()}};
  const c=HSSpotifyOperations.create({capture:ctx,current,timeoutMs:1500,transport:({operation,payload,signal})=>requestMusic("/mock-spotify",{operation,payload},signal),observe:async({operation,payload})=>{const r=await requestMusic("/mock-spotify-observe",{operation,payload});return r.status===200?r.data:{state:"unknown"}},durable:{read:()=>HSArqRuntime.musicJournal(JSON.parse(m.storage.getItem(key)),m.owner,R),write:v=>m.storage.setItem(key,JSON.stringify(HSArqRuntime.musicJournal(v,m.owner,R)))}});
  return verification?c.verify(operation,p):c.execute(operation,p);
 })}catch{return {ok:false,code:"music-blocked"}}
}
function backupContract(){
 const validate=(j,owner)=>{const store={getItem:()=>JSON.stringify(j)},s=B.migrate({activeBookSlug:B.IV});return HSConsolidatedSync.create({storage:store,storageKey:"journal",state:s,registry:R,persistence:P,commit:()=>{throw Error("no write")},isLocalCurrent:()=>false,owner:()=>owner,protocol:2,newOperationId:()=>crypto.randomUUID(),transport:()=>{throw Error("no transport")}}).inspectJournal()};
 const rb=HSArqLabBackup.create({registry:R,projectRecord:HSSyncRecovery.record,validateJournal:validate});
 return HSArqRuntime.createBackup({registry:R,readingBackup:rb,validateJournal:validate,books:B});
}
async function exportProfile(){
 const owner=reader,pr=profile,selection=epoch(),s=profileStore;if(!owner||!pr||!s||!writerLease?.held)throw Error("no profile");
 return navigator.locks.request("hs-sync:arq-b2-journal-"+owner,()=>navigator.locks.request("arq-b3-music:"+owner,()=>{
  if(reader!==owner||profile!==pr||epoch()!==selection||!writerLease?.held)throw Error("stale profile");
  const [rk,jk,mk]=pr.keys;
  return backupContract().exportAll(owner,P.load(s,rk,{activeBookSlug:B.IV},B),JSON.parse(s.getItem(jk)),JSON.parse(s.getItem(mk)));
 }));
}
async function restoreProfile(raw,owner){
 // Restore only before a profile is opened; no active coordinator for this destination.
 try{return await lock(()=>navigator.locks.request("arq-c1-profile:"+owner,()=>{
  if(reader===owner)throw Error("active reader");
  backupContract().restore(raw,owner,HSArqRuntime.profile(localStorage,owner));return {ok:true};
 }))}catch{return {ok:false,code:"restore-blocked"}}
}
async function migrateProfile(owner,approved){
 try{return await lock(()=>navigator.locks.request("arq-c1-profile:"+owner,()=>{
  if(reader===owner)throw Error("active reader");
  backupContract().migrateLegacy(owner,HSArqRuntime.profile(localStorage,owner),{approved});return {ok:true};
 }))}catch{return {ok:false,code:"migration-blocked"}}
}
async function reviewRecovery(raw,owner){
 try{
  if(build!=="2")return {ok:false,code:"feature-unavailable"};
  const ownerAtStart=reader,pr=profile,l=writerLease,selection=epoch(),storage=profileStore;
  if(owner!==ownerAtStart||!l?.held||!pr||!storage)throw Error("active owner required");
  return await navigator.locks.request("hs-sync:arq-b2-journal-"+owner,()=>navigator.locks.request("arq-b3-music:"+owner,()=>{
   if(reader!==owner||writerLease!==l||!l.held||profile!==pr||epoch()!==selection)throw Error("stale");
   const contract=backupContract(),[rk,jk,mk]=pr.keys;
   const current=contract.exportAll(owner,P.load(storage,rk,{activeBookSlug:B.IV},B),JSON.parse(storage.getItem(jk)),JSON.parse(storage.getItem(mk)));
   return HSArqCutover.stageRecovery(current,contract.validate(raw,owner),localStorage,owner);
  }));
 }catch{return {ok:false,code:"review-blocked"}}
}
window.arq=Object.freeze({connect:testConnect,exportProfile,restoreProfile,migrateProfile,reviewRecovery,refresh,resource,openView,closeView,snapshot,build,ready:()=>frameReady,log:(n,notes)=>command("log",n,notes),push:(...a)=>command("push",...a),verify:(...a)=>command("verify",...a),reopen:n=>command("reopen",n),switchBook:b=>command("switchBook",b),write,command,musical,logout:()=>{localStorage.removeItem(KEY);channel.postMessage("logout");invalidate()},offlineReady:()=>!!lease});
setInterval(()=>{if(lease&&lease.expires<=Date.now()){clear();render()}},1000);
boot();
})();
