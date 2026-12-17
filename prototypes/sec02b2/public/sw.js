'use strict';
const VERSION=__VERSION__,CACHE='sec02b2-shell-'+VERSION;
const SHELL=['/','/app.js','/manifest.json','/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll(SHELL.map(p=>new Request(p,{cache:'reload'})))}catch(err){await caches.delete(CACHE);throw err}})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('sec02b2-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.search||!SHELL.includes(u.pathname))return;e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(u.pathname)||fetch(e.request)})())});
// Deliberately no postMessage command handler. Protected URLs never enter shell cache.
