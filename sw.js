const CACHE="heresy-score-v0191";
const PATCH="./patch-v0102.js";
const ASSETS=["./prototypes/ux3b3/bridge.js","./prototypes/ux3b3/contract.js","./prototypes/ux3b3/adapter.js","./prototypes/ux3b3/view.html","./prototypes/ux3b3/theme-policy.js","./prototypes/ux3b3/layout.css","./prototypes/ux3b3/themes.css","./","./index.html","./manifest.webmanifest","./patch-v0102.js","./scripts/app-build.js","./scripts/book-registry.js","./scripts/book-state.js","./scripts/reading-engine.js","./scripts/spotify-read-adapter.js","./scripts/local-persistence.js","./scripts/private-art.js","./scripts/book-backup.js","./scripts/book-switch.js","./scripts/spotify-resilient.js","./scripts/score-readiness.js","./scripts/editorial-score-engine.js","./scripts/spotify-runtime-fit.js","./scripts/spotify-bookvi-pilot.js","./scripts/spotify-audit-panel.js","./scripts/chapter-deck.js","./scripts/music-quality-gate.js","./scripts/bookvi-prelude-panel.js","./scripts/bookvi-read-ahead.js","./scripts/dramatis-personae-v2.js","./scripts/archive-search-v2.js","./scripts/reader-design-v2.js","./scripts/spotify-folder-guide.js","./scripts/reader-ux-v3.js","./scripts/visual-archive-ui.js","./scripts/reader-foundation.js","./scripts/reading-recovery.js","./styles/reader-foundation.css","./assets/visuals/caliban-first-archive.svg","./assets/visuals/caliban-first-archive.webp","./assets/visuals/caliban-characters-v0190.webp","./scripts/compact-reader.js","./scripts/portrait-crop.js","./scripts/portrait-pack.js","./scripts/feedback-direction.js","./scripts/p2-diagnostics.js","./scripts/scene-transition-markers.js","./scripts/spotify-chapter-resume.js","./scripts/portrait-compendium-help.js","./scripts/fulgrim-archive-curated.js","./data/fulgrim-score.js","./data/fulgrim-future-scores.js","./data/descent-of-angels.js","./data/descent-of-angels-future-scores.js","./data/descent-next-scene-review.js","./data/descent-ch09-ch11-cinematic.js","./data/descent-rest-of-book-cinematic.js","./data/descent-source-anchored-v0191.js","./scripts/score-alignment-qa.js","./styles/themes/horus-heresy.css","./data/visual-registry.js","./data/fulgrim-chapter-metrics.json","./data/fulgrim-ch09-bridge.js","./data/fulgrim-curated-art.js","./assets/ui/portraits/fulgrim/fulgrim.webp","./assets/ui/portraits/fulgrim/solomon-demeter.webp","./assets/ui/portraits/fulgrim/ostian-delafour.webp","./assets/ui/portraits/fulgrim/serena-dangelus.webp","./assets/ui/portraits/fulgrim/bequa-kynska.webp","./assets/ui/portraits/fulgrim/paljor-dorji.webp","./assets/ui/portraits/fulgrim/julius-kaesoron.webp","./assets/ui/portraits/fulgrim/marius-vairosean.webp","./assets/ui/portraits/fulgrim/gaius-caphen.webp","./assets/ui/portraits/fulgrim/coraline-aseneca.webp","./assets/ui/portraits/fulgrim/eidolon.webp","./assets/ui/portraits/fulgrim/vespasian.webp","./assets/ui/portraits/fulgrim/fabius.webp","./assets/ui/portraits/fulgrim/saul-tarvitz.webp","./assets/ui/portraits/fulgrim/lucius.webp","./assets/ui/portraits/fulgrim/ferrus-manus.webp","./data/eisenstein-score.js","./data/eisenstein-compendium.js","./assets/ui/icons/app-icon-maskable-512.png","./assets/ui/icons/app-icon-512.png","./assets/ui/icons/app-icon-192.png","./assets/ui/symbols/aquila.png","./assets/ui/symbols/skull-bw-1.png","./assets/ui/symbols/administratum.png","./assets/ui/animated/administratum.gif"];

/* Install essential executable sources atomically. An incomplete new build
   must NEVER replace a fully working previous offline cache. */
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const essential=ASSETS.filter(p=>p==="./"||p==="./assets/visuals/caliban-first-archive.svg"||p==="./assets/visuals/caliban-first-archive.webp"||p==="./assets/visuals/caliban-characters-v0190.webp"||/\.(?:js|json|css|html|webmanifest)$/.test(p));
 const optional=ASSETS.filter(p=>!essential.includes(p));
 await Promise.all(essential.map(async path=>{
  const response=await fetch(path,{cache:"reload"});
  if(!response.ok)throw Error("Heresy Score required asset failed: "+path+" ("+response.status+")");
  await cache.put(path,response);
 }));
 // Artwork can fail independently; never block the reading shell because of
 // an optional portrait. The UI must expose its normal local fallback.
 await Promise.allSettled(optional.map(async path=>{
  const response=await fetch(path,{cache:"reload"});
  if(response.ok)await cache.put(path,response);
 }));
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith("heresy-score-v")&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));

async function patchedPage(request){
  let res;
  try{res=await fetch(request,{cache:"no-store"})}catch(e){res=await (await caches.open(CACHE)).match("./index.html")}
  if(!res)return new Response("Heresy Score offline",{status:503,headers:{"Content-Type":"text/plain"}});
  let txt=await res.text();
  if(!txt.includes('src="./patch-v0102.js"'))txt=txt.replace("</body>",'<script src="./patch-v0102.js"></script><script src="./scripts/private-art.js"></script><script src="./scripts/book-backup.js"></script><script src="./data/fulgrim-score.js"></script><script src="./scripts/book-switch.js"></script><script src="./scripts/portrait-crop.js"></script><script src="./scripts/portrait-pack.js"></script><script src="./scripts/feedback-direction.js"></script><script src="./scripts/p2-diagnostics.js"></script><script src="./scripts/scene-transition-markers.js"></script></body>');
  if(!txt.includes('src="./data/fulgrim-curated-art.js"'))txt=txt.replace('<script src="./scripts/book-switch.js"></script>','<script src="./data/fulgrim-curated-art.js"></script><script src="./scripts/book-switch.js"></script>');

  if(!txt.includes('src="./scripts/fulgrim-archive-curated.js"'))txt=txt.replace('<script src="./scripts/portrait-crop.js"></script>','<script src="./scripts/fulgrim-archive-curated.js"></script><script src="./scripts/portrait-crop.js"></script>');
  if(!txt.includes('src="./data/fulgrim-future-scores.js'))txt=txt.replace(/(<script src="\\.\/data\/fulgrim-score\\.js[^"]*"><\/script>)/,'$1<script src="./data/fulgrim-future-scores.js?v=0131"></script>');
  let headers=new Headers(res.headers);headers.set("Content-Type","text/html; charset=utf-8");headers.set("Cache-Control","no-cache");
  return new Response(txt,{status:res.status,statusText:res.statusText,headers});
}

self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 if(e.request.mode==="navigate"&&!url.pathname.endsWith("/prototypes/ux3b3/view.html")){e.respondWith(patchedPage(e.request));return;}
 const source=/\.(?:js|json|css|html|webmanifest)$/i.test(url.pathname);
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(source){
   // Network-first for executable app sources: a successful deploy must not
   // be hidden by an old cached runtime file on an installed Android PWA.
   try{
    const response=await fetch(e.request,{cache:"no-store"});
    if(response.ok){await cache.put(e.request,response.clone());return response;}
    return (await cache.match(e.request))||response;
   }catch(error){
    return (await cache.match(e.request))||new Response("Offline code not cached",{status:503});
   }
  }
  const saved=await cache.match(e.request);
  if(saved)return saved;
  try{
   const response=await fetch(e.request);
   if(response.ok)await cache.put(e.request,response.clone());
   return response;
  }catch(error){return new Response("Offline asset unavailable",{status:503});}
 })());
});


