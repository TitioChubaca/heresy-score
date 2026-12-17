/* Simulated command coordinator. Never wire to live Spotify in M02D2B. */
(function(root){
"use strict";
const fail=(code,extra={})=>Object.freeze({ok:false,code,...extra});
const id=x=>typeof x==="string"&&/^[A-Za-z0-9]+$/.test(x);
const uri=x=>typeof x==="string"&&/^spotify:track:[A-Za-z0-9]+$/.test(x);
function canonical(operation,p){
 if(!p||!id(p.accountId))throw Error("Invalid account");
 const a=p.accountId;
 if(operation==="createPlaylist"){
  if(typeof p.book!=="string"||!/^[a-z0-9-]+$/.test(p.book)||!Number.isSafeInteger(p.unit)||p.unit<1||typeof p.name!=="string"||!p.name.trim())throw Error("Invalid creation");
  return [a,"unit",p.book,p.unit].join(":");
 }
 if(operation==="replaceItems"||operation==="renamePlaylist"){
  if(!id(p.playlistId))throw Error("Invalid playlist");
  if(operation==="replaceItems"&&(!Array.isArray(p.uris)||!p.uris.length||!p.uris.every(uri)))throw Error("Invalid tracks");
  if(operation==="renamePlaylist"&&(typeof p.name!=="string"||!p.name.trim()))throw Error("Invalid name");
  return [a,"playlist",p.playlistId].join(":");
 }
 if(["play","pause","next","previous"].includes(operation)){
  if(!id(p.deviceId))throw Error("Invalid device");
  if(operation==="play"&&p.playlistId!==undefined&&!id(p.playlistId))throw Error("Invalid playlist");
  if(operation==="play"&&p.positionMs!==undefined&&(!Number.isSafeInteger(p.positionMs)||p.positionMs<0))throw Error("Invalid position");
  return [a,"playback"].join(":");
 }
 throw Error("Unsupported command");
}
function create({transport,capture,current,observe,timeoutMs,clock}){
 if(typeof observe!=="function")throw Error("Observation required");
 const adapter=root.HSIntegrationContracts.createSpotify({transport,capture,current,timeoutMs,clock});
 const locks=new Map(),uncertain=new Map(),created=new Map();
 let epoch=0,connected=true;
 const disconnect=()=>{connected=false;epoch++;adapter.disconnect()};
 const reconnect=()=>{connected=true;epoch++;adapter.reconnect()};
 async function execute(operation,payload){
  let key,p;try{p=JSON.parse(JSON.stringify(payload));key=canonical(operation,p)}catch{return fail("invalid-operation")}
  if(!connected)return fail("disconnected");
  if(locks.has(key))return fail("duplicate");
  if(uncertain.has(key))return fail("verification-required",{outcomeUnknown:true});
  if(operation==="createPlaylist"&&created.has(key))return Object.freeze({ok:true,code:"already-created",data:created.get(key)});
  const token=capture(),e=epoch;
  const valid=()=>connected&&e===epoch&&current(token);
  const entry={operation,payload:p};locks.set(key,entry);
  try{
   if(!valid())return fail("stale");
   const result=await adapter.execute(operation,p,key);
   if(result.outcomeUnknown||!valid()){
    uncertain.set(key,entry);
    return fail(result.code||"stale",{outcomeUnknown:true});
   }
   if(operation==="createPlaylist"&&result.ok){if(!id(result.data?.id)){uncertain.set(key,entry);return fail("verification-required",{outcomeUnknown:true})}created.set(key,result.data)}
   return result;
  }finally{if(locks.get(key)===entry)locks.delete(key)}
 }
 async function verify(operation,payload){
  let key;try{key=canonical(operation,payload)}catch{return fail("invalid-operation")}
  if(!connected)return fail("disconnected");
  const entry=uncertain.get(key);if(!entry)return fail("nothing-to-verify");
  if(locks.has(key))return fail("duplicate");
  const token=capture(),e=epoch;locks.set(key,entry);
  try{
   const evidence=await observe({operation:entry.operation,payload:JSON.parse(JSON.stringify(entry.payload))});
   if(!connected||e!==epoch||!current(token))return fail("stale",{outcomeUnknown:true});
   // Only a positive observation of the intended result can resolve uncertainty.
   // Absence is not proof that an earlier command will never be applied.
   if(evidence?.state!=="confirmed")return fail("confirmation-required",{outcomeUnknown:true});
   if(entry.operation==="createPlaylist"){if(!id(evidence.data?.id))return fail("confirmation-required",{outcomeUnknown:true});created.set(key,evidence.data)}
   uncertain.delete(key);
   return Object.freeze({ok:true,code:"confirmed",data:evidence.data??null});
  }catch{return fail("verification-failed",{outcomeUnknown:true})}
  finally{if(locks.get(key)===entry)locks.delete(key)}
 }
 return Object.freeze({execute,verify,disconnect,reconnect});
}
root.HSSpotifyOperations=Object.freeze({create});
})(typeof window!=="undefined"?window:globalThis);
