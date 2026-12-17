'use strict';
const $=id=>document.getElementById(id);
let session=null,epoch=0;
const key='sec02b1-authorized';
function load(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
function save(v){localStorage.setItem(key,JSON.stringify(v))}
function clear(){epoch++;session=null;localStorage.removeItem(key);$('result').textContent=''}
async function connect(code){clear();const mine=epoch;const r=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code}),cache:'no-store'});if(!r.ok)throw Error('identity');const s=await r.json();if(mine!==epoch)return false;session=s;return true}
async function disconnect(){const token=session?.token;clear();if(token)try{await fetch('/logout',{method:'POST',headers:{Authorization:'Bearer '+token}})}catch{}}
const scope=(s,b,u,k)=>JSON.stringify([s.reader,s.version,b,u,k]);
async function get(b,u,k){const s=session,mine=epoch;if(!s)return {status:401};if(s.expires<=Date.now()){clear();return {status:401}};const id=scope(s,b,u,k);
 try{const r=await fetch('/content/'+encodeURIComponent(b)+'/'+u+'/'+k,{headers:{Authorization:'Bearer '+s.token},cache:'no-store'});
 if(mine!==epoch)return {status:409};if(!r.ok){const d=load();delete d[id];save(d);if(r.status===401)clear();return {status:r.status}}
 const v=await r.json();if(mine!==epoch||v.schema!==1||v.reader!==s.reader||v.version!==s.version||v.book!==b||v.unit!==u||v.kind!==k||v.expires<=Date.now())return {status:409};
 const d=load();d[id]=v;save(d);return {status:200,source:'online',value:v.payload};
 }catch(err){if(mine!==epoch)return {status:409};if(s.expires<=Date.now()){clear();return {status:401}};const v=load()[id];if(!v||v.schema!==1||v.reader!==s.reader||v.version!==s.version||v.book!==b||v.unit!==u||v.kind!==k||v.expires<=Date.now())return {status:503};return {status:200,source:'offline',value:v.payload}}
}
$('connect').onclick=async()=>{try{$('status').textContent=await connect($('code').value)?'Conectado':'Sessão substituída'}catch{$('status').textContent='Falha de identidade'}finally{$('code').value=''}};
$('disconnect').onclick=async()=>{await disconnect();$('status').textContent='Desconectado'};
$('request').onclick=async()=>{$('result').textContent=JSON.stringify(await get($('book').value,Number($('unit').value),$('kind').value))};
window.lab=Object.freeze({connect,disconnect,get});navigator.serviceWorker.register('/sw.js').catch(()=>{});
