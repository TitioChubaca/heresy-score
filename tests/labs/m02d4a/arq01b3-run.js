"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
module.exports=async({w,device,memory,h,authority,token,tokenB,tmp,book})=>{
 const R=w.HSBookRegistry,V=w.HSSyncRecovery,B=w.HSBooks,P=w.HSPersistence;
 let groups=0;const pass=s=>{groups++;console.log("B3 PASS "+s)};
 const legacy={version:1,pending:{},conflicts:{},reopened:{},receipts:{},archive:{}};
 const key=JSON.stringify(["synthetic-a",book,1]);
 function validate(raw,owner,protocol){const store=memory({journal:typeof raw==="string"?raw:JSON.stringify(raw)}),state=P.load(store,"reading",{activeBookSlug:book},B);return w.HSConsolidatedSync.create({storage:store,storageKey:"journal",state,registry:R,persistence:P,commit:()=>{throw Error("no writes")},isLocalCurrent:()=>true,owner:()=>owner,protocol,newOperationId:()=>crypto.randomUUID(),transport:()=>{throw Error("no network")}}).inspectJournal()}
 function migrate(old,{approve=true,fail=false,owner="synthetic-a",stale=false}={}){
  const raw=JSON.stringify(old);let dest=raw,writes=0;
  const r=w.HSArqLabPolicy.migrateV1({raw,owner,approved:approve,validateV1:(s,o)=>validate(s,o,1),validateV2:(s,o)=>validate(s,o,2),read:()=>stale?"changed":dest,replace:x=>{if(fail)throw Error("quota");dest=x;writes++}});
  return {r,dest,writes,raw}
 }
 let m=migrate(legacy,{approve:false});assert(!m.r.ok&&m.raw===m.dest);
 m=migrate(legacy);assert(m.r.ok&&JSON.parse(m.dest).protocol===2&&m.writes===1);
 for(const option of [{fail:true},{stale:true}]){m=migrate(legacy,option);assert(!m.r.ok&&m.dest===m.raw)}
 const pending={...legacy,pending:{[key]:{payload:{minutes:5},expectedRevision:null}}};m=migrate(pending);assert.equal(m.r.code,"legacy-reconciliation-required");assert.equal(m.dest,m.raw);
 const receipt={...legacy,receipts:{[key]:{payload:{minutes:5},revision:"1"}}};m=migrate(receipt);assert.equal(m.r.code,"legacy-reconciliation-required");assert.equal(m.dest,m.raw);
 const reopen={...legacy,reopened:{[key]:{revision:"1"}}};m=migrate(reopen);assert.equal(m.r.code,"legacy-reconciliation-required");assert.equal(m.dest,m.raw);
 const row={owner_hash:"synthetic-a",book_slug:book,chapter:1,payload:{minutes:6},revision:"2",tombstone:false,updated_at:null};
 const conflict={reason:"revision-conflict",local:{minutes:5},remote:row};
 m=migrate({...legacy,conflicts:{[key]:conflict},archive:{[key]:[conflict]}});assert(m.r.ok);assert.deepEqual(JSON.parse(m.dest).conflicts[key],conflict);
 m=migrate({...legacy,conflicts:{[key]:conflict}},{owner:"synthetic-b"});assert.equal(m.r.code,"foreign-owner");assert.equal(m.raw,m.dest);
 pass("explicit v1 migration: empty and compatible conflict/archive only; pending/receipts/reopened/foreign/quota/stale preserve original");
 // A B2 validated journal roundtrip can be used by the B3 writer guard, without inventing an operation.
 const store=memory(),d=device(w,store,h.transport(token));
 d.commit(s=>B.switchBook(s,"fulgrim"));d.log(1,"synthetic B3");
 assert((await d.a.push(1,null)).ok);
 d.commit(s=>w.HSReadingEngine.reopen(s,1,1400000));h.dropNext();assert(!(await d.a.push(1,"1","reopen")).ok);
 const writerFor=x=>w.HSArqLabPolicy.createWriter({lock:fn=>fn(),current:()=>true,commit:x.commit,inspect:x.a.inspectJournal,registry:R,state:x.state,owner:"synthetic-a"});
 const writer=writerFor(d);let before=JSON.stringify(d.state);assert.equal((await writer.run("cancel")).code,"reconciliation-required");assert.equal((await writer.run("finish")).code,"reconciliation-required");assert.equal(JSON.stringify(d.state),before);assert.equal((await writer.run("cloudPushChapter")).code,"legacy-writer-blocked");
 const backup=require("./arq01b2-backup").create({registry:R,projectRecord:V.record,validateJournal:(j,o)=>validate(j,o,2)});
 d.commit(s=>{s.spotify={playlists:Object.fromEntries(R.list().flatMap(b=>b.units.map(u=>[R.playlistKey(b.slug,u.index),{id:"MockPlaylist"+b.slug.replaceAll("-","")+u.index,accessToken:"SYNTH_SECRET"}]))),refreshToken:"SYNTH_SECRET"}});
 const snap=backup.exportSnapshot("synthetic-a",d.state,d.a.inspectJournal());assert.equal(Object.keys(snap.reading.spotify.playlists).length,67);assert(!JSON.stringify(snap).includes("SYNTH_SECRET"));const k=JSON.stringify(["synthetic-a","fulgrim",1]);assert.equal(snap.journal.pending[k].action,"reopen");assert.equal(snap.reading.books.fulgrim.pendingReopens[1].record.notes,"synthetic B3");
 let saved=null;assert.throws(()=>backup.restoreSnapshot(snap,"synthetic-a",{read:()=>saved,replace:()=>{throw Error("quota")}}));assert.equal(saved,null);
 backup.restoreSnapshot(snap,"synthetic-a",{read:()=>saved,replace:x=>saved=x});
 const restored=device(w,memory({reading:JSON.stringify(saved.reading),journal:JSON.stringify(saved.journal)}),h.transport(token));const rw=writerFor(restored);
 assert.equal((await rw.run("cancel")).code,"reconciliation-required");
 const pushes=()=>h.calls.filter(x=>x.operation==="pushLog").length;const count=pushes();
 assert((await restored.a.verify(1)).ok);assert.equal(pushes(),count);assert((await rw.run("cancel")).ok);assert.equal(restored.state.done[1].notes,"synthetic B3");assert((await restored.a.push(1,"2","complete")).ok);assert.equal(pushes(),count+1);
 assert.equal((await rw.run("log",1,"overwrite")).code,"existing-record");
 pass("uncertain reopen cancel and finish blocked across backup/restart; verified tombstone then explicit compensation, no overwrite");
 const config={origin:h.origin,token,tokenB,control:authority.control,backup:snap,profile:path.join(tmp,"b3-browser")};
 await new Promise((resolve,reject)=>{const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01b3-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});const timer=setTimeout(()=>{child.kill();reject(Error("browser timeout"))},180000);child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("B3 browser exit "+code))});child.stdin.end(JSON.stringify(config))});
 console.log("ARQ01B3 NODE PG PASS "+groups+"/2");
};
