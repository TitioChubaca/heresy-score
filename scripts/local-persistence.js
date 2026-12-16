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
root.HSPersistence={load,save};
})(typeof window!=="undefined"?window:globalThis);
