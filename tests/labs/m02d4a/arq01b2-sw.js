"use strict";
const VERSION=Number("__SHELL_VERSION__"),CACHE="arq-b2-shell-"+VERSION,CONTROL="arq-b2-shell-control",HASHES=__SHELL_HASHES__;
const SHELL=Object.keys(HASHES[VERSION]);
async function valid(response,path,version){
 if(!response?.ok||!HASHES[version]?.[path])return false;
 const bytes=await response.clone().arrayBuffer(),hash=await crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")===HASHES[version][path];
}
async function complete(version){
 const c=await caches.open("arq-b2-shell-"+version);
 if((await c.keys()).length!==SHELL.length)return false;
 for(const p of SHELL)if(!await valid(await c.match(p),p,version))return false;
 return true;
}
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 try{
  for(const p of SHELL){const r=await fetch(p+"?shell="+VERSION,{cache:"no-store",redirect:"error"});if(!await valid(r,p,VERSION))throw Error("asset digest "+p+" v"+VERSION);await c.put(p,r)}
  if(!await complete(VERSION))throw Error("incomplete shell v"+VERSION);
  await self.skipWaiting()
 }catch(err){console.error("C1 install failed",String(err));await caches.delete(CACHE);throw err}
})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{
 if(e.data?.type==="version"&&e.ports[0])e.ports[0].postMessage(VERSION);
 if(e.data?.type==="rollback"&&VERSION===2&&e.source?.url===location.origin+"/demo")e.waitUntil((async()=>{if(await complete(1)){const m=await caches.open(CONTROL);await m.put("/selected",new Response("1"))}})());
});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.search||!SHELL.includes(u.pathname))return;
 e.respondWith((async()=>{
  const m=await caches.open(CONTROL),s=await m.match("/selected"),version=VERSION===2&&s&&await s.text()==="1"?1:VERSION;
  const c=await caches.open("arq-b2-shell-"+version),r=await c.match(u.pathname);
  // Never fall through to a newer network response or mix incompatible shell generations.
  return await valid(r,u.pathname,version)?r:new Response("Shell integrity failure",{status:503,headers:{"cache-control":"no-store","content-type":"text/plain"}});
 })());
});
