/* ARQ01B1 contract only: no grant issuance, UI wiring or protected payload. */
(function(root){
"use strict";
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
function identity(readerId){if(!id(readerId))throw Error("Invalid reader");return Object.freeze({readerId})}
function unit(registry,book,index,unitId){const u=registry.unit(book,index);if(!u||unitId!==undefined&&u.id!==unitId)throw Error("Invalid unit");return Object.freeze({bookSlug:book,unitId:u.id,sequenceIndex:index,playlistKey:registry.playlistKey(book,index)})}
function projection(registry,state,book,authorizedPrefix=0){
 const b=registry.get(book);if(!b||!Number.isSafeInteger(authorizedPrefix)||authorizedPrefix<0||authorizedPrefix>b.unitCount)throw Error("Invalid projection");
 const s=state.books[book]||{},done=s.done||{},pending=s.pendingReopens||{};
 let prefix=0;while(prefix<b.unitCount&&done[prefix+1]&&!pending[prefix+1])prefix++;
 const completed=b.units.filter(u=>done[u.index]&&!pending[u.index]).length;
 // No local progress can authorize new content. This is a restrictive projection, not proof of grant.
 return Object.freeze({bookSlug:book,completedUnits:completed,totalUnits:b.unitCount,localPrefix:prefix,authorizedPrefix:Math.min(prefix,authorizedPrefix),capabilities:Object.freeze({reading:true,music:false,archive:false})});
}
function contentRef(registry,{readerId,bookSlug,sequenceIndex,unitId,kind,editorialVersion,shellBuild,authEpoch}){
 if(!id(readerId)||!["music","narrative","image"].includes(kind)||!id(editorialVersion)||!id(shellBuild)||!Number.isSafeInteger(authEpoch)||authEpoch<0)throw Error("Invalid resource scope");
 return Object.freeze({readerId,...unit(registry,bookSlug,sequenceIndex,unitId),kind,editorialVersion,shellBuild,authEpoch});
}
root.HSArqContracts=Object.freeze({identity,unit,projection,contentRef});
})(typeof window!=="undefined"?window:globalThis);
