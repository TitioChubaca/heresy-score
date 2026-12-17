'use strict';
const $=id=>document.getElementById(id);
const KEY='sec02b2-state',LOCK='sec02b2-state-lock',JWK=__PUBLIC_KEY__;
const verifyKey=crypto.subtle.importKey('jwk',JWK,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function verify(envelope){
 try{if(!envelope||typeof envelope.body!=='string'||typeof envelope.signature!=='string')return null;
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await verifyKey,bytes(envelope.signature),new TextEncoder().encode(envelope.body)))return null;
 const v=JSON.parse(new TextDecoder().decode(bytes(envelope.body)));
 return v.schema===1&&Number.isFinite(v.expires)&&v.expires>Date.now()?v:null;
 }catch{return null}
}
let online=null;
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'null')||{epoch:'none',lease:null,packages:{}}}catch{return {epoch:'invalid',lease:null,packages:{}}}}
function write(s){localStorage.setItem(KEY,JSON.stringify(s))}
const lock=fn=>navigator.locks.request(LOCK,fn);
function reset(){const s={epoch:crypto.randomUUID(),lease:null,packages:{}};write(s);online=null;$('result').textContent='';return s.epoch}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){if(online&&online.epoch!==read().epoch)online=null;$('result').textContent=''}});
async function connect(code){
 const epoch=await lock(reset);
 const r=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code}),cache:'no-store'});
 if(!r.ok)return false;const value=await r.json(),lease=await verify(value.lease);
 if(!lease||lease.kind!=='lease'||typeof value.token!=='string')return false;
 return lock(()=>{const s=read();if(s.epoch!==epoch)return false;write({...s,lease:value.lease});online={epoch,token:value.token};return true});
}
async function disconnect(){const token=online?.token;await lock(reset);if(token)try{await fetch('/logout',{method:'POST',headers:{Authorization:'Bearer '+token}})}catch{}}
const scope=(l,b,u,k)=>JSON.stringify([l.reader,l.version,b,u,k]);
const match=(v,l,b,u,k)=>v&&v.reader===l.reader&&v.version===l.version&&v.book===b&&v.unit===u&&v.kind===k&&v.payload&&typeof v.payload==='object';
async function get(b,u,k){
 const start=read(),l=await verify(start.lease);if(!l||l.kind!=='lease')return {status:401};
 const id=scope(l,b,u,k);
 const offline=()=>lock(async()=>{const s=read();if(s.epoch!==start.epoch)return {status:409};const current=await verify(s.lease);if(!current||current.reader!==l.reader||current.version!==l.version)return {status:401};const v=await verify(s.packages[id]);return match(v,l,b,u,k)?{status:200,source:'offline',value:v.payload}:{status:503}});
 if(!online||online.epoch!==start.epoch)return offline();
 let r;try{r=await fetch('/content/'+encodeURIComponent(b)+'/'+u+'/'+k,{headers:{Authorization:'Bearer '+online.token},cache:'no-store'})}catch{return offline()}
 if(!r.ok)return lock(()=>{const s=read();if(s.epoch!==start.epoch)return {status:409};try{if(r.status===401)reset();else if(r.status===403){delete s.packages[id];write(s)}}catch{return {status:507}}return {status:r.status}});
 let envelope;try{envelope=await r.json()}catch{return {status:502}};
 const v=await verify(envelope);if(!match(v,l,b,u,k))return {status:409};
 return lock(async()=>{const s=read();if(s.epoch!==start.epoch)return {status:409};if(!await verify(s.lease)||v.expires<=Date.now())return {status:401};try{write({...s,packages:{...s.packages,[id]:envelope}})}catch{return {status:507}}return {status:200,source:'online',value:v.payload}});
}
$('connect').onclick=async()=>{try{$('status').textContent=await connect($('code').value)?'Conectado':'Falha de identidade'}catch{$('status').textContent='Falha de identidade'}finally{$('code').value=''}};
$('disconnect').onclick=async()=>{await disconnect();$('status').textContent='Desconectado'};
$('request').onclick=async()=>{$('result').textContent=JSON.stringify(await get($('book').value,Number($('unit').value),$('kind').value))};
window.lab=Object.freeze({connect,disconnect,get});navigator.serviceWorker.register('/sw.js').catch(()=>{});
