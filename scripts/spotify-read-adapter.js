/* Spotify authentication and read-only transport. Dependencies injected. */
(function(root){
"use strict";
function create({fetch,readAuth,writeAuth,captureAccount,currentAccount,captureReading,currentReading,clock=Date.now,timeoutMs=25000}){
 let pending=null,epoch=0,blockedUntil=0;
 const error=(message,status)=>Object.assign(Error(message),{status});
 const stale=()=>error("Spotify context changed");
 const valid=(e,t)=>e===epoch&&currentAccount(t);
 function invalidate(){epoch++;pending=null;}
 async function request(url,opt){
  if(clock()<blockedUntil)throw error("Spotify HTTP 429: retry later",429);
  const controller=new AbortController();let timer;
  try{
   return await Promise.race([Promise.resolve().then(async()=>{
    const r=await fetch(url,{...opt,signal:controller.signal});
    if(r.status===429){const raw=r.headers?.get("Retry-After"),n=raw==null||raw===""?NaN:Number(raw),at=Date.parse(raw);blockedUntil=Math.max(blockedUntil,clock()+(Number.isFinite(n)&&n>=0?n*1000:Number.isFinite(at)?Math.max(0,at-clock()):1000))}
    const raw=await r.text();let data={};if(raw)try{data=JSON.parse(raw)}catch{throw error("Spotify non-JSON response (HTTP "+r.status+")",r.status)}
    return {status:r.status,ok:r.ok,data};
   }),new Promise((_,reject)=>{timer=setTimeout(()=>{reject(error("Spotify timeout"));controller.abort()},timeoutMs)})]);
  }finally{clearTimeout(timer)}
 }
 async function token(body){
  const e=epoch,t=captureAccount();
  const r=await request("https://accounts.spotify.com/api/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(body)});
  if(!valid(e,t))throw stale();
  if(!r.ok)throw error("Spotify HTTP "+r.status+" token error",r.status);
  const j=r.data;if(typeof j.access_token!=="string"||!j.access_token)throw error("Spotify invalid token response");
  const auth={accessToken:j.access_token,expiresAt:clock()+(j.expires_in||3600)*1000-60000};
  if(j.refresh_token)auth.refreshToken=j.refresh_token;
  writeAuth(auth);return j.access_token;
 }
 function refresh(rejectedToken){
  const a=readAuth();
  if(rejectedToken&&a.accessToken&&a.accessToken!==rejectedToken&&clock()<a.expiresAt)return Promise.resolve(a.accessToken);
  if(!a.refreshToken||!a.clientId)return Promise.reject(error("Spotify not connected"));
  if(pending&&valid(pending.epoch,pending.account))return pending.promise;
  const entry={epoch,account:captureAccount()};
  entry.promise=token({grant_type:"refresh_token",refresh_token:a.refreshToken,client_id:a.clientId}).finally(()=>{if(pending===entry)pending=null});
  pending=entry;return entry.promise;
 }
 function access(){const a=readAuth();return a.accessToken&&clock()<a.expiresAt?Promise.resolve(a.accessToken):refresh()}
 async function query(path){
  if(typeof path!=="string"||!/^\/(?:me\/player(?:\/devices)?|tracks(?:\/[A-Za-z0-9]+)?|search)(?:\?|$)/.test(path))throw error("Spotify unsupported read path");
  const e=epoch,reading=captureReading(),account=captureAccount();
  const check=()=>{if(e!==epoch||!currentReading(reading)||!currentAccount(account))throw stale()};
  let value=await access();check();
  const send=()=>request("https://api.spotify.com/v1"+path,{method:"GET",cache:"no-store",headers:{Authorization:"Bearer "+value}});
  let r=await send();check();
  if(r.status===401){value=await refresh(value);check();r=await send();check()}
  if(!r.ok)throw error("Spotify HTTP "+r.status+" ("+path.split("?")[0]+")",r.status);
  return r.data;
 }
 return Object.freeze({token,refresh,access,query,invalidate});
}
root.HSSpotifyRead=Object.freeze({create});
})(typeof window!=="undefined"?window:globalThis);
