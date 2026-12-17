'use strict';
const $=id=>document.getElementById(id);
const KEY='sec02b3-state',LOCK='sec02b3-state-lock',JWK=__PUBLIC_KEY__,SHELL=__SHELL__;
const verifyKey=crypto.subtle.importKey('jwk',JWK,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function verified(e,key){if(!e||typeof e.body!=='string'||e.body.length>131072||typeof e.signature!=='string'||e.signature.length>128)return null;if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes(e.signature),new TextEncoder().encode(e.body)))return null;return JSON.parse(new TextDecoder().decode(bytes(e.body)))}
async function verify(envelope){
 try{const cert=await verified(envelope?.cert,await verifyKey);if(!cert||cert.kind!=='signer'||cert.schema!==1||cert.expires<=Date.now())return null;
 const key=await crypto.subtle.importKey('jwk',cert.key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);const v=await verified(envelope,key);
 return v&&v.schema===1&&Number.isFinite(v.issued)&&v.issued<=Date.now()+1000&&Number.isFinite(v.expires)&&v.expires>Date.now()?v:null;
 }catch{return null}
}
let online=null,blocked=false;const TOMB='sec02b3-logout';const channel=new BroadcastChannel('sec02b3');channel.onmessage=e=>{if(e.data==='logout'){blocked=true;online=null;$('result').textContent=''}};
function read(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&typeof s.epoch==='string'&&s.packages&&typeof s.packages==='object'&&!Array.isArray(s.packages)?s:{epoch:'none',lease:null,packages:{}}}catch{return {epoch:'invalid',lease:null,packages:{}}}}
function write(s){localStorage.setItem(KEY,JSON.stringify(s))}
const lock=fn=>navigator.locks.request(LOCK,fn);
function reset(){blocked=true;online=null;localStorage.setItem(TOMB,'1');const s={epoch:crypto.randomUUID(),lease:null,packages:{}};write(s);$('result').textContent='';return s.epoch}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===TOMB||e.key===null){if(online&&online.epoch!==read().epoch)online=null;blocked=!!localStorage.getItem(TOMB);$('result').textContent=''}});
async function connect(code){
 const epoch=await lock(reset);
 const r=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code}),cache:'no-store'});
 if(!r.ok)return false;const value=await r.json(),lease=await verify(value.lease);
 if(!lease||lease.kind!=='lease'||typeof value.token!=='string')return false;
 return lock(()=>{const s=read();if(s.epoch!==epoch)return false;write({...s,lease:value.lease,highWater:Date.now()});localStorage.removeItem(TOMB);blocked=false;online={epoch,token:value.token};return true});
}
async function disconnect(){const token=online?.token;blocked=true;online=null;channel.postMessage('logout');let ok=true;try{await lock(reset)}catch{ok=false;try{localStorage.removeItem(KEY)}catch{}}if(token)try{await fetch('/logout',{method:'POST',headers:{Authorization:'Bearer '+token}})}catch{}return ok}
const scope=(l,b,u,k)=>JSON.stringify([l.reader,l.version,b,u,k]);
const validPayload=(p,k,b,u)=>k==='narrative'?typeof p.text==='string'&&p.text.length<=4096:k==='image'?typeof p.alt==='string'&&typeof p.svg==='string'&&p.svg.length<=4096:k==='music'&&p.playlistKey===b+':'+u&&Array.isArray(p.tracks)&&p.tracks.length<=100&&p.tracks.every(t=>typeof t.id==='string'&&Number.isFinite(t.seconds)&&t.seconds>0&&Number.isFinite(t.offsetMs)&&t.offsetMs>=0)&&Array.isArray(p.markers)&&p.markers.every(m=>typeof m.id==='string'&&Number.isFinite(m.offsetMs)&&m.offsetMs>=0);
const match=(v,l,b,u,k)=>v&&v.reader===l.reader&&v.version===l.version&&v.epoch===l.epoch&&v.book===b&&v.unit===u&&v.kind===k&&v.payload&&typeof v.payload==='object'&&validPayload(v.payload,k,b,u);
async function get(b,u,k){
 if(blocked||localStorage.getItem(TOMB))return {status:401};if(!['synthetic-a','synthetic-b'].includes(b)||!Number.isInteger(u)||u<1||u>(b==='synthetic-a'?3:1)||!['music','narrative','image'].includes(k))return {status:400};
 const start=read();if(Date.now()+1000<(start.highWater||0))return {status:401};const l=await verify(start.lease);if(!l||l.kind!=='lease')return {status:401};
 const id=scope(l,b,u,k);
 const offline=()=>lock(async()=>{if(blocked||localStorage.getItem(TOMB))return {status:401};const s=read();if(s.epoch!==start.epoch)return {status:409};const current=await verify(s.lease);if(!current||current.reader!==l.reader||current.version!==l.version)return {status:401};const v=await verify(s.packages[id]);return match(v,l,b,u,k)?{status:200,source:'offline',value:v.payload}:{status:503}});
 if(!online||online.epoch!==start.epoch){let check;try{check=await fetch('/reconcile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(start.lease),cache:'no-store'})}catch{return offline()}if(!check.ok)return lock(()=>{if(read().epoch!==start.epoch)return {status:409};try{reset()}catch{}return {status:401}});return offline()}
 let r;try{r=await fetch('/content/'+encodeURIComponent(b)+'/'+u+'/'+k,{headers:{Authorization:'Bearer '+online.token},cache:'no-store'})}catch{return offline()}
 if(!r.ok)return lock(()=>{const s=read();if(s.epoch!==start.epoch)return {status:409};try{if(r.status===401)reset();else if(r.status===403){reset()}}catch{return {status:507}}return {status:r.status}});
 let envelope;try{const body=await r.text();if(body.length>200000)return {status:502};envelope=JSON.parse(body)}catch{return {status:502}};
 const v=await verify(envelope);if(!match(v,l,b,u,k))return {status:409};
 return lock(async()=>{const s=read();if(s.epoch!==start.epoch||blocked||localStorage.getItem(TOMB))return {status:409};if(!await verify(s.lease)||v.expires<=Date.now())return {status:401};try{write({...s,highWater:Math.max(s.highWater||0,Date.now()),packages:{...s.packages,[id]:envelope}})}catch{return {status:507}}return {status:200,source:'online',value:v.payload}});
}
$('connect').onclick=async()=>{try{$('status').textContent=await connect($('code').value)?'Conectado':'Falha de identidade'}catch{$('status').textContent='Falha de identidade'}finally{$('code').value=''}};
$('disconnect').onclick=async()=>{$('status').textContent=await disconnect()?'Desconectado':'Falha ao limpar armazenamento'};
$('request').onclick=async()=>{$('result').textContent=JSON.stringify(await get($('book').value,Number($('unit').value),$('kind').value))};
window.lab=Object.freeze({connect,disconnect,get,shell:SHELL});navigator.serviceWorker.register('/sw.js').catch(()=>{});
