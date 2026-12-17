"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {create}=require("./identity"),{world,memory,preview}=require("./dry-run"),builder=require("./build");
const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>assert.deepEqual(copy(a),copy(b));
function binding(){return {readerId:crypto.randomUUID(),owner:"synthetic-b"}}
test("stable reader, legacy owner uniqueness, recovery rotates sessions and proof",()=>{
 let now=100;const a=create({clock:()=>now,prove:({subject,owner,proof})=>proof===subject+":"+owner});
 const x=a.enroll("a","synthetic-a","a:synthetic-a"),y=a.enroll("b","synthetic-b","b:synthetic-b");
 assert.notEqual(x.readerId,y.readerId);assert.throws(()=>a.enroll("c","synthetic-a","c:synthetic-a"));assert.throws(()=>a.login("a","bad"));
 assert.equal(a.login("a","a:synthetic-a").readerId,x.readerId);assert.throws(()=>a.recover(x.readerId,"b",x.recovery,"b:synthetic-a"));assert.throws(()=>a.recover(x.readerId,"c",y.recovery,"c:synthetic-a"));
 const r=a.recover(x.readerId,"c",x.recovery,"c:synthetic-a");assert.equal(r.readerId,x.readerId);assert.equal(r.owner,x.owner);assert.equal(a.resolve(x.session),null);assert.equal(a.resolve(y.session).readerId,y.readerId);
 assert.throws(()=>a.recover(x.readerId,"d",x.recovery,"d:synthetic-a"));assert.throws(()=>a.login("a","a:synthetic-a"));
 now+=120001;assert.equal(a.resolve(r.session),null);
});
function fixture(version){
 const {w,R,B,contract}=world(),owner="synthetic-b",book=B.V;
 const s=B.migrate({schemaVersion:4,activeBookSlug:book});
 s.books[B.IV].done={1:{minutes:8,notes:"historical fictional",sceneMarkers:[{kind:"need-calm",elapsedMs:35}]}};
 s.books[B.IV].status="reading";s.books[book].rating={value:4,max:5,unit:"fixture",source:"fixture"};
 s.books[book].done={1:{minutes:9,notes:"suspended fictional",sceneMarkers:[{kind:"need-action",elapsedMs:42}]},2:{minutes:7,notes:"pending fictional"},3:{minutes:4,notes:"confirmed fictional",cloudSynced:true}};
 s.done=copy(s.books[book].done);
 // Reopen most recent completed unit in a separate historical book; active book contains suspended record.
 s.books[book].pendingReopens={1:{record:s.done[1],reopenedAt:"2026-01-01T00:00:00.000Z"}};delete s.done[1];
 s.active={chapter:1,startedAt:1700000000000,resumedAt:1700000000000,elapsedMs:42000,paused:true,pausedAt:1700000042000,sceneMarkers:[{kind:"need-action",elapsedMs:42}]};
 B.persistActive(s);
 s.spotify={playlists:Object.fromEntries(R.list().flatMap(b=>b.units.map(u=>[R.playlistKey(b.slug,u.index),{id:"MockPlaylist"+b.order+"_"+u.index}])) )};
 // Existing synthetic backup contract allows only alphanumeric mock IDs.
 for(const v of Object.values(s.spotify.playlists))v.id=v.id.replace("_","X");
 const j=w.HSArqRuntime.emptyJournal(),m=w.HSArqRuntime.emptyMusic(),key=n=>JSON.stringify([owner,book,n]);
 const record=w.HSSyncRecovery.record;
 j.pending[key(2)]={payload:record(s.done[2]),expectedRevision:null,operationId:"pending-2",action:"save"};
 j.receipts[key(3)]={revision:"1",payload:record(s.done[3]),operationId:"confirmed-3",action:"save",expectedRevision:null};
 j.reopened[key(1)]={revision:"2"};
 j.conflicts[key(2)]={reason:"revision-conflict",local:record(s.done[2]),remote:{owner_hash:owner,book_slug:book,chapter:2,revision:"2",tombstone:false,payload:{minutes:10},updated_at:null}};
 j.archive[key(2)]=[copy(j.conflicts[key(2)])];
 m.uncertain=[["MockB:playback",{operation:"next",payload:{accountId:"MockB",book,unit:1,deviceId:"MockDevice",commandId:"a".repeat(32)}}]];
 m.created=[["MockB:unit:"+book+":1",{id:"MockPlaylistOne"}]];
 m.confirmed=[["b".repeat(32),{operation:"createPlaylist",payload:{accountId:"MockB",book,unit:1,deviceId:"MockDevice",commandId:"b".repeat(32),name:"Synthetic One"},data:{id:"MockPlaylistOne"}}]];
 // Canonicalize through the original validators, not custom fixture projections.
 const valid=contract.exportAll(owner,s,j,m);
 valid.reading.schemaVersion=version;
 return {raw:[valid.reading,valid.journal,valid.music].map(JSON.stringify),owner};
}
test("v3/v4 rich dry run reports all fields and preserves uncertain journals, receipts, history and 67 associations",()=>{
 const a=fixture(3),b=fixture(4),id=binding(),p=preview({binding:id,raw:a.raw}),q=preview({binding:id,raw:b.raw});
 assert.equal(p.ok,true,p.code);assert.equal(q.ok,true,q.code);same(p.snapshot,q.snapshot);
 assert.equal(p.sourcePreserved,true);assert.equal(p.journalIdentical,true);assert.equal(p.musicIdentical,true);
 assert.equal(Object.keys(p.snapshot.reading.spotify.playlists).length,67);
 assert.equal(Object.keys(p.snapshot.journal.pending).length,1);assert.equal(Object.keys(p.snapshot.journal.receipts).length,1);assert.equal(Object.keys(p.snapshot.journal.conflicts).length,1);assert.equal(Object.keys(p.snapshot.journal.archive).length,1);assert.equal(Object.keys(p.snapshot.journal.reopened).length,1);assert.equal(p.snapshot.music.uncertain.length,1);assert.equal(p.snapshot.music.confirmed.length,1);
 assert.equal(p.snapshot.reading.active.paused,true);assert.equal(p.snapshot.reading.active.sceneMarkers[0].elapsedMs,42);
 assert(p.fields.some(x=>x.field==="schemaVersion"&&x.kind==="changed"));assert(q.fields.every(x=>x.kind==="preserved"));
 console.log("C4 MIGRATION",JSON.stringify({v3:p.fields.reduce((a,x)=>(a[x.kind]=(a[x.kind]||0)+1,a),{}),v4:q.fields.reduce((a,x)=>(a[x.kind]=(a[x.kind]||0)+1,a),{}),playlistKeys:67,journalIdentical:true,musicIdentical:true}));
});
test("dry run rejects unknown nonempty, divergent alias, foreign owner, v1 uncertainty and occupied destination",()=>{
 const {raw}=fixture(4),id=binding();
 for(const mutate of [
  x=>x[0].unknown={notMapped:123},x=>x[0].done[3].minutes=999,x=>{const k=Object.keys(x[1].pending)[0];x[1].pending[k.replace("synthetic-b","synthetic-a")]=x[1].pending[k];delete x[1].pending[k]},
  x=>{delete x[1].protocol},x=>x[2].uncertain[0][1].payload.refreshToken="SECRET_SENTINEL"
 ]){const x=raw.map(JSON.parse);mutate(x);const r=x.map(JSON.stringify),before=r.slice(),p=preview({binding:id,raw:r});assert(!p.ok,p.code);same(r,before);assert(p.sourcePreserved)}
 assert.equal(preview({binding:id,raw,destinationEmpty:false}).code,"scope-or-occupied");
});
test("empty restore preserves all canonical sections; occupied and wrong owner denied; quota fails atomically",()=>{
 const {raw,owner}=fixture(4),p=preview({binding:binding(),raw});assert(p.ok,p.code);
 const {w,contract}=world(),store=memory(),pr=w.HSArqRuntime.profile(store,owner);
 contract.restore(p.snapshot,owner,pr);same(pr.inspect().values.map(JSON.parse),[p.snapshot.reading,p.snapshot.journal,p.snapshot.music]);
 const before=store.dump();assert.throws(()=>contract.restore(p.snapshot,owner,pr));same(store.dump(),before);
 const wrong=memory();assert.throws(()=>contract.restore(p.snapshot,"synthetic-a",w.HSArqRuntime.profile(wrong,"synthetic-a")));same(wrong.dump(),{});
 const failing=memory(),q={...failing,setItem:(k,v)=>{if(k.startsWith("arq-c1-profile-"))throw Error("quota");failing.setItem(k,v)}};
 assert.throws(()=>contract.restore(p.snapshot,owner,w.HSArqRuntime.profile(q,owner)));same(failing.dump(),{});
});
test("build reproducible with same public key and rejects modified asset or unexpected file",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-c4-build-test-"));
 try{
  const key=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"}).publicKey.export({format:"jwk"}),a=path.join(tmp,"a"),b=path.join(tmp,"b");
  same(builder.build(a,key),builder.build(b,key));
  fs.appendFileSync(path.join(a,"shell-2","demo.js"),"\n// corrupted");assert.throws(()=>builder.audit(a));
  fs.writeFileSync(path.join(b,"shell-1","extra.js"),"");assert.throws(()=>builder.audit(b));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
