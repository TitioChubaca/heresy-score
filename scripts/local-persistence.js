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
// Volatile scope generations: never serialize them into backups or user data.
const scopes=new WeakMap();
function scope(state){
 let s=scopes.get(state);
 if(!s){s={book:0,session:0,cloud:0,spotify:0};scopes.set(state,s)}
 return s;
}
function identity(s){return {
 book:s.activeBookSlug,
 session:JSON.stringify([s.activeBookSlug,s.active?.chapter,s.active?.startedAt,!!s.active]),
 cloud:JSON.stringify([s.cloud?.token,s.cloud?.url,s.cloud?.anonKey,s.cloud?.enabled]),
 spotify:JSON.stringify([s.spotify?.clientId,s.spotify?.refreshToken,!!s.spotify?.accessToken])
}}
function capture(state,kind){return {kind,version:scope(state)[kind],value:identity(state)[kind]}}
function current(state,token){return !!token&&scope(state)[token.kind]===token.version&&identity(state)[token.kind]===token.value}
// Synchronous JSON-state transaction: persist draft before publishing it.
function transact(storage,key,state,books,mutate){
 const before=identity(state),draft=JSON.parse(JSON.stringify(state));
 const result=mutate(draft);
 if(result&&typeof result.then==="function")throw Error("Async state transaction not supported");
 save(storage,key,draft,books);
 for(const k of Object.keys(state))if(!Object.prototype.hasOwnProperty.call(draft,k))delete state[k];
 Object.assign(state,draft);
 const after=identity(state),g=scope(state);for(const k of Object.keys(g))if(before[k]!==after[k])g[k]++;
 return result;
}
root.HSPersistence={load,save,transact,capture,current};
})(typeof window!=="undefined"?window:globalThis);
