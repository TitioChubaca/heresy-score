'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLab}=require('./server');
test('origin authorization and explicit offline limit using fictional data',async()=>{
 const lab=createLab();await new Promise(r=>lab.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+lab.server.address().port;
 const a=lab.session(),b=lab.session(),offline=new Map();
 const get=async(path,token,options={})=>{const r=await fetch(base+path,{...options,headers:token?{Authorization:'Bearer '+token}:{}});
 return {status:r.status,body:await r.text(),cache:r.headers.get('cache-control')}};
 try{
  let r=await get('/catalog');assert.equal(r.status,200);assert(!r.body.includes('SYNTH_LOCKED'));
  for(const n of [1,2,3])assert.equal((await get('/units/'+n)).status,401);
  r=await get('/units/1',a);assert.equal(r.status,200);assert.equal(r.cache,'private, no-store');offline.set('unit1',r.body);
  for(const n of [2,3]){r=await get('/units/'+n,a);assert.equal(r.status,403);assert(!r.body.includes('SYNTH_LOCKED'))}
  assert.equal((await get('/units/2?clearance=3',a)).status,404);
  assert.equal((await get('/units/2',a,{method:'POST'})).status,405);
  for(const path of ['/server.js','/data/future.json','/grant','/units/4'])assert.equal((await get(path,a)).status,404);
  lab.grant(a,2);r=await get('/units/2',a);assert.equal(r.status,200);assert(r.body.includes('SYNTH_LOCKED_UNIT_2'));assert(!r.body.includes('SYNTH_LOCKED_UNIT_3'));offline.set('unit2',r.body);
  assert.equal((await get('/units/2',b)).status,403);assert.equal((await get('/units/3',a)).status,403);
  lab.grant(a,1);assert.equal((await get('/units/2',a)).status,403);
  assert(offline.get('unit2').includes('SYNTH_LOCKED_UNIT_2')); // previously delivered bytes cannot be recalled
  lab.revoke(a);assert.equal((await get('/units/1',a)).status,401);
  assert(!offline.has('unit3'));
  console.log('PASS catalog, unauthenticated/direct requests, locked units, forged grant, account separation, unlock, revoke, offline retention limitation');
 }finally{await new Promise(r=>lab.server.close(r))}
});
