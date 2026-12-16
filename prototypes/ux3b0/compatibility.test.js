'use strict';
const assert=require('node:assert/strict');
require('../ux3a/contract.js');require('./adapter.js');
const A=globalThis.HSBookCompatibility,V='fulgrim',VI='descent-of-angels',IV='flight-of-the-eisenstein';
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name)}
const state=()=>({schemaVersion:4,activeBookSlug:VI,books:{[IV]:{done:{}},[V]:{done:{}},[VI]:{done:{}}},done:{25:{notes:'PRIVATE'}},spotify:{refreshToken:'SECRET'},cloud:{token:'SECRET'}});
const project=(s,extra={})=>A.project({state:s,...extra});
test('real slugs and unit labels',()=>{let p=project(state());assert.equal(p.snapshot.books.length,3);assert.equal(p.details[VI].units[0].label,'Prelude');assert.equal(p.details[VI].units[1].label,'Capítulo 1');assert.equal(p.details[VI].units[23].label,'Capítulo 23');assert.equal(p.details[VI].units[24].label,'Aftermath')});
test('legacy mirror ignored and no private fields',()=>{let p=project(state());assert.equal(p.details[VI].clearance,0);assert(!JSON.stringify(p).includes('SECRET'));assert(!JSON.stringify(p).includes('PRIVATE'))});
test('gaps do not unlock narrative or images',()=>{let s=state();s.books[VI].done={1:{},2:{},4:{},26:{},3:false};let p=project(s,{archiveByBook:{[VI]:[{id:'known',name:'Known',kind:'people',unlock:2,tile:'zahariel',artUnlock:4},{id:'blocked',name:'BLOCKED',kind:'world',unlock:4},{id:'invalid',name:'INVALID',kind:'people'}]}});assert.equal(p.details[VI].clearance,2);assert.equal(p.snapshot.books[2].progress,12);assert.equal(p.snapshot.books[2].archive.length,1);assert.equal(p.snapshot.books[2].archive[0].tile,null);assert(!JSON.stringify(p).includes('BLOCKED'))});
test('art independent clearance',()=>{let s=state();s.books[VI].done={1:{},2:{}};let p=project(s,{archiveByBook:{[VI]:[{id:'known',name:'Known',kind:'people',unlock:1,artUnlock:2,tile:'zahariel'}]}});assert.equal(p.snapshot.books[2].archive[0].tile,'zahariel')});
test('reopen revokes clearance',()=>{let s=state();s.books[VI].done={1:{},2:{},3:{}};s.books[VI].pendingReopens={2:{record:{}}};let p=project(s);assert.equal(p.details[VI].clearance,1);assert.equal(p.details[VI].nextUnit,2)});
test('active paused session preserves sequence',()=>{let s=state();s.books[VI].active={chapter:25,paused:true};let p=project(s);assert.equal(p.snapshot.activeId,VI);assert.equal(p.snapshot.books[2].currentUnit,'Aftermath');assert.equal(p.details[VI].activeUnit,25)});
test('completion derives from records not stale status',()=>{let s=state();s.books[V].status='completed';assert.equal(project(s).snapshot.books[1].status,'new');s.books[V].done=Object.fromEntries(Array.from({length:25},(_,i)=>[i+1,{}]));assert.equal(project(s).snapshot.books[1].status,'done')});
test('no mutation and per-book isolation',()=>{let s=state();s.books[V].done={1:{}};let before=JSON.stringify(s);let p=project(s);assert.equal(JSON.stringify(s),before);assert.equal(p.details[V].clearance,1);assert.equal(p.details[VI].clearance,0)});
test('future registry shaped manifest',()=>{let p=project(state(),{catalog:[{slug:'fiction',title:'Fiction',number:99,series:'Other',units:[{index:1,label:'Opening'},{index:2,label:'Closing'}]}]});assert.equal(p.snapshot.books[0].id,'fiction');assert.equal(p.details.fiction.units[1].label,'Closing')});
test('invalid manifests rejected',()=>{assert.throws(()=>project(state(),{catalog:[{slug:VI,title:'Book',number:6,chapterCount:24}]}));assert.throws(()=>project(state(),{catalog:[{slug:'x',title:'Book',number:1,units:[{index:2,label:'Bad'}]}]}))});
test('capabilities deny by default',()=>{assert.equal(project(state()).snapshot.books[0].capabilities.reading,false);assert.equal(project(state(),{capabilitiesByBook:{[IV]:{reading:true}}}).snapshot.books[0].capabilities.reading,true)});
console.log(n+' tests passed');
