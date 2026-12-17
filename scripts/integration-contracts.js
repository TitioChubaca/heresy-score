/* Isolated integration contracts. Transport and context are injected; no runtime wiring. */
(function(root){
"use strict";
const operations=Object.freeze({
 spotify:Object.freeze({playback:"read",devices:"read",playlist:"read",tracks:"read",search:"read",refresh:"write",play:"write",pause:"write",next:"write",previous:"write",createPlaylist:"write",replaceItems:"write",renamePlaylist:"write"}),
 supabase:Object.freeze({probe:"read",pullLogs:"read",pushLog:"write"})
});
const failure=(code,extra={})=>Object.freeze({ok:false,code,...extra});
function classify(status,retryAfter){
 if(status===401)return failure("unauthorized",{status});
 if(status===403)return failure("forbidden",{status});
 if(status===429)return failure("rate-limited",{status,retryAfterMs:retryAfter});
 if(status>=500)return failure("unavailable",{status});
 return failure("http-error",{status});
}
function retryDelay(value,now){
 if(value===null||value===undefined||String(value).trim()==="")return null;
 const n=Number(value);if(Number.isFinite(n)&&n>=0)return Math.ceil(n*1000);
 const date=Date.parse(value);return Number.isFinite(date)?Math.max(0,date-now):null;
}
function createAdapter(service,{transport,capture,current,timeoutMs=10000,clock=Date.now}){
 if(!Object.hasOwn(operations,service)||typeof transport!=="function"||typeof capture!=="function"||typeof current!=="function"||!Number.isFinite(timeoutMs)||timeoutMs<=0)throw Error("Invalid adapter configuration");
 let connected=true,epoch=0,blockedUntil=0;const pending=new Map();
 function disconnect(){connected=false;epoch++;pending.clear()}
 function reconnect(){connected=true;epoch++;pending.clear()}
 async function execute(operation,payload,requestKey){
  if(!Object.hasOwn(operations[service],operation)||typeof requestKey!=="string"||!requestKey.trim())return failure("invalid-operation");
  if(!connected)return failure("disconnected");
  if(clock()<blockedUntil)return failure("rate-limited",{retryAfterMs:blockedUntil-clock()});
  const token=capture(),generation=epoch,write=operations[service][operation]==="write";
  const valid=()=>connected&&generation===epoch&&current(token);
  if(!valid())return failure("stale");
  const key=operation+":"+requestKey;
  const previous=pending.get(key);
  if(previous)return failure("duplicate");
  const marker={};pending.set(key,marker);
  let timer;const controller=new AbortController();
  try{
   // No automatic retry, particularly for writes whose outcome is uncertain.
   const response=await Promise.race([
    Promise.resolve().then(()=>{if(!valid())return null;return transport({service,operation,payload,signal:controller.signal})}),
    new Promise(resolve=>{timer=setTimeout(()=>{resolve({timeout:true});controller.abort()},timeoutMs)})
   ]);
   if(!valid())return failure("stale",{outcomeUnknown:write});
   if(response?.timeout)return failure("timeout",{outcomeUnknown:write});
   if(!response||!Number.isInteger(response.status)||response.status<100||response.status>599)return failure("invalid-response",{outcomeUnknown:write});
   if(response.status>=200&&response.status<300)return Object.freeze({ok:true,status:response.status,data:response.data??null});
   const retryAfter=retryDelay(response.retryAfter,clock());
   if(response.status===429&&retryAfter!==null)blockedUntil=Math.max(blockedUntil,clock()+retryAfter);
   const error=classify(response.status,retryAfter);
   return write&&response.status>=500?failure(error.code,{status:response.status,outcomeUnknown:true}):error;
  }catch(e){return valid()?failure("unavailable",{outcomeUnknown:write}):failure("stale",{outcomeUnknown:write})}
  finally{clearTimeout(timer);if(pending.get(key)===marker)pending.delete(key)}
 }
 return Object.freeze({execute,disconnect,reconnect});
}
root.HSIntegrationContracts=Object.freeze({operations,createSpotify:options=>createAdapter("spotify",options),createSupabase:options=>createAdapter("supabase",options)});
})(typeof window!=="undefined"?window:globalThis);
