/* Local reading state persistence. Preserve existing key and serialized format. */
(function(root){
"use strict";
function load(storage,key,fallback,books){
 return books.migrate(JSON.parse(storage.getItem(key)||"null")||fallback);
}
function save(storage,key,state,books){
 books.persistActive(state);
 storage.setItem(key,JSON.stringify(state));
}
// Synchronous JSON-state transaction: persist draft before publishing it.
function transact(storage,key,state,books,mutate){
 const draft=JSON.parse(JSON.stringify(state));
 const result=mutate(draft);
 if(result&&typeof result.then==="function")throw Error("Async state transaction not supported");
 save(storage,key,draft,books);
 for(const k of Object.keys(state))if(!Object.prototype.hasOwnProperty.call(draft,k))delete state[k];
 Object.assign(state,draft);
 return result;
}
root.HSPersistence={load,save,transact};
})(typeof window!=="undefined"?window:globalThis);
