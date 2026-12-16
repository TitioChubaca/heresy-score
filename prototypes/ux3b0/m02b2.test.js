const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
require('../ux3a/contract.js');require('./adapter.js');
const ref='0b770eb09b7a3a16de2e767eca7cfae08b2f6ec4';
const read=p=>cp.execFileSync('git',['show',ref+':'+p],{encoding:'utf8'});
const w={};vm.runInNewContext(read('scripts/book-registry.js')+read('scripts/book-state.js'),{window:w});
const R=w.HSBookRegistry,B=w.HSBooks,A=HSBookCompatibility,V=B.V,VI=B.VI;
const s=B.migrate({activeBookSlug:VI,books:{[V]:{done:Object.fromEntries(Array.from({length:25},(_,i)=>[i+1,{}]))},[VI]:{done:{1:{},2:{},4:{}},active:{chapter:3,paused:true}}}});
const before=JSON.stringify(s);
const input={state:s,registry:R,capabilitiesByBook:{[VI]:{archive:true}},archiveByBook:{[VI]:[{id:'safe',name:'Known',kind:'people',unlock:2},{id:'blocked',name:'BLOCKED_PERSON',kind:'people',unlock:3},{id:'place',name:'BLOCKED_PLACE',kind:'world',unlock:4}]}};
const p=A.project(input);assert.equal(JSON.stringify(s),before);assert.equal(p.snapshot.books.find(b=>b.id===V).status,'done');assert.equal(p.snapshot.books.find(b=>b.id===VI).status,'reading');assert.equal(p.snapshot.books.find(b=>b.id===VI).progress,12);assert.equal(p.snapshot.activeId,VI);assert.equal(p.details[VI].playlistKey,VI+':3');assert.equal(p.details[VI].clearance,2);assert(!JSON.stringify(p).includes('BLOCKED_'));
for(const b of R.list()){const d=p.details[b.slug];assert.equal(d.units.length,b.unitCount);for(const u of b.units){const v=d.units[u.index-1];for(const k of ['index','id','kind','chapterNumber','label'])assert.equal(v[k],u[k]);assert.equal(R.playlistKey(b.slug,u.index),b.slug+':'+u.index)}}
assert.equal(p.details[VI].units[0].label,'Prelude');assert.equal(p.details[VI].units[24].label,'Aftermath');
assert.equal(A.project({...input,capabilitiesByBook:{}}).snapshot.books.find(b=>b.id===VI).archive.length,0);
console.log('PASS M02B2 pinned registry + state: 67 units, progress, sessions, clearance, capabilities, no mutation');
