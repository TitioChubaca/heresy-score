"use strict";
const VERSION=Number("__SHELL_VERSION__"),CACHE="arq-b2-shell-"+VERSION,CONTROL="arq-b2-shell-control";
const SHELL=["/demo","/demo.js","/view","/view.js","/theme.css","/manifest.json"];
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{for(const p of SHELL){const r=await fetch(p+"?shell="+VERSION,{cache:"no-store"});if(!r.ok)throw Error("asset");await c.put(p,r)}await self.skipWaiting()}catch(err){await caches.delete(CACHE);throw err}})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data?.type==="version"&&e.ports[0])e.ports[0].postMessage(VERSION);if(e.data?.type==="rollback"&&VERSION===2&&e.source?.url===location.origin+"/demo")e.waitUntil((async()=>{const c=await caches.open("arq-b2-shell-1");if((await c.keys()).length===SHELL.length){const m=await caches.open(CONTROL);await m.put("/selected",new Response("1"))}})())});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.search||!SHELL.includes(u.pathname))return;e.respondWith((async()=>{const m=await caches.open(CONTROL),s=await m.match("/selected"),c=await caches.open(VERSION===2&&s&&await s.text()==="1"?"arq-b2-shell-1":CACHE);return await c.match(u.pathname)||fetch(e.request)})())});
