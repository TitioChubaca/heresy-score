'use strict';
const VERSION=__VERSION__,CACHE='sec02b3-shell-'+VERSION;
const SHELL=['/','/app.js','/manifest.json','/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll(SHELL.map(p=>new Request(p,{cache:'reload'})))}catch(err){await caches.delete(CACHE);throw err}})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('sec02b3-shell-')&&k!==CACHE&&k!=='sec02b3-shell-1')await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='shell-version'&&e.ports[0]){e.ports[0].postMessage(VERSION);return}if(e.data?.type==='rollback-shell'&&VERSION===2&&e.source?.url===location.origin+'/')e.waitUntil((async()=>{const c=await caches.open('sec02b3-shell-1');if((await c.keys()).length!==SHELL.length)return;const meta=await caches.open('sec02b3-control');await meta.put('/selected',new Response('1'));})())});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.search||!SHELL.includes(u.pathname))return;e.respondWith((async()=>{const meta=await caches.open('sec02b3-control');const selected=await meta.match('/selected');const c=await caches.open(VERSION===2&&selected&&await selected.text()==='1'?'sec02b3-shell-1':CACHE);return await c.match(u.pathname)||fetch(e.request)})())});
// Deliberately no postMessage command handler. Protected URLs never enter shell cache.
