'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLab}=require('./origin'),{createCache}=require('./offline');
test('protected delivery and cache isolation',async()=>{
 let now=100000;const lab=createLab(()=>now);await new Promise(r=>lab.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+lab.server.address().port;
 const a=lab.register(),b=lab.register(),ta=lab.exchange(a),tb=lab.exchange(b),cache=createCache(()=>now);
 const get=async(p,t)=>{const r=await fetch(base+p,{headers:t?{Authorization:'Bearer '+t}:{}});return {status:r.status,text:await r.text(),cc:r.headers.get('cache-control')}};
 const unit=(n,k,book='fiction-a')=>'/content/'+book+'/'+n+'/'+k;
 try{
 const precache=JSON.parse((await get('/precache.json')).text);
 for(const p of precache){const r=await get(p);assert.equal(r.status,200);assert(!/SYNTH_PROTECTED|SYNTH_IMAGE|fake-track-/.test(r.text))}
 for(const p of ['/origin.js','/offline.js','/private/fiction-a.json','/public/manifest.json','/../origin.js'])assert.equal((await get(p)).status,404);
 assert.equal(lab.exchange('invalid'),null);
 lab.grant(a,'fiction-a',[],1);lab.grant(b,'fiction-a',[],null);
 assert.equal((await get(unit(1,'music'))).status,401);
 assert.equal((await get(unit(1,'music'),tb)).status,403);
 assert.equal((await get(unit(1,'music','fiction-b'),ta)).status,403);
 let r=await get(unit(1,'music'),ta);assert.equal(r.status,200);assert.equal(r.cc,'private, no-store');
 let m=JSON.parse(r.text);assert.equal(m.payload.playlistKey,'fiction-a:1');assert.deepEqual(m.payload.tracks.map(x=>[x.id,x.seconds,x.entryMs]),[['fake-track-1',60,0],['fake-track-2',90,60000]]);assert.equal(m.payload.markers[0].offsetMs,60000);
 cache.connect(m.reader,m.version);assert(cache.accept(m));assert.deepEqual(cache.read('fiction-a',1,'music'),m);
 for(const p of [unit(1,'narrative'),unit(1,'image'),unit(2,'music'),unit(3,'narrative')]){r=await get(p,ta);assert.equal(r.status,403);assert(!/SYNTH_PROTECTED|SYNTH_IMAGE/.test(r.text))}
 assert.equal((await get(unit(2,'narrative')+'?completed=3',ta)).status,404);
 lab.grant(a,'fiction-a',[1,3],2);
 assert.equal((await get(unit(3,'narrative'),ta)).status,403);
 r=await get(unit(1,'narrative'),ta);assert.equal(r.status,200);assert(cache.accept(JSON.parse(r.text)));
 assert.equal((await get(unit(1,'image'),ta)).status,403);
 lab.grant(a,'fiction-a',[1],2,[1]);assert.equal((await get(unit(1,'image'),ta)).status,200);
 assert.equal((await get(unit(2,'music'),ta)).status,200);assert.equal((await get(unit(2,'narrative'),ta)).status,403);
 assert.equal(cache.read('fiction-a',2,'narrative'),null);
 lab.grant(a,'fiction-a',[],1);assert.equal((await get(unit(1,'narrative'),ta)).status,403);assert(cache.read('fiction-a',1,'narrative'));
 lab.grant(b,'fiction-a',[],1);const bm=JSON.parse((await get(unit(1,'music'),tb)).text);cache.connect(bm.reader,bm.version);assert.equal(cache.read('fiction-a',1,'music'),null);assert(!cache.accept(m));assert(cache.accept(bm));
 cache.connect(bm.reader,2);assert.equal(cache.read('fiction-a',1,'music'),null);assert(!cache.accept(bm));
 cache.connect(bm.reader,1);assert(cache.accept(bm));now+=86400001;assert.equal(cache.read('fiction-a',1,'music'),null);assert.equal((await get(unit(1,'music'),tb)).status,401);
 const fresh=lab.exchange(b);lab.logout(fresh);assert.equal((await get(unit(1,'music'),fresh)).status,401);cache.disconnect();assert.equal(cache.read('fiction-a',1,'music'),null);
 console.log('PASS public allowlist, identity, book/unit/type, gap, independent art, exact music projection, offline retention, version, expiry, logout');
 }finally{await new Promise(r=>lab.server.close(r))}
});
