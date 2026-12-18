"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const modules=["book-registry","book-state","local-persistence","reading-engine","integration-contracts","sync-conflict-recovery","consolidated-sync","arq-contracts"];
const source=modules.map(n=>fs.readFileSync(path.join(__dirname,"../../../scripts",n+".js"),"utf8")).join("\n");
function world(){const w={};vm.runInNewContext(source,{window:w,AbortController,setTimeout,clearTimeout});return w}
function storage(file){return {getItem(k){return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8"))[k]??null:null},setItem(k,v){const x=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{};x[k]=v;fs.writeFileSync(file+".tmp",JSON.stringify(x));fs.renameSync(file+".tmp",file)}}}
function mutex(){let tail=Promise.resolve();return (_,fn)=>{const x=tail.then(fn);tail=x.catch(()=>{});return x}}
const book="flight-of-the-eisenstein";
function device(store,transport,owner="synthetic-a",lock=mutex(),timeoutMs=4000){
 const w=world(),R=w.HSBookRegistry,B=w.HSBooks,P=w.HSPersistence,E=w.HSReadingEngine;
 const identity=w.HSArqContracts.identity(owner);
 const state=P.load(store,"reading",{activeBookSlug:book,spotify:{playlists:{[book+":1"]:{id:"fake"}}}},B);
 let baseline=store.getItem("reading");
 const fresh=()=>store.getItem("reading")===baseline;
 const commit=fn=>{if(!fresh())throw Error("stale");const r=P.transact(store,"reading",state,B,fn);baseline=store.getItem("reading");return r};
 const a=w.HSConsolidatedSync.create({storage:store,storageKey:"journal",lock,transport,state,registry:R,persistence:P,commit,isLocalCurrent:fresh,owner:()=>identity.readerId,protocol:2,newOperationId:()=>crypto.randomUUID(),timeoutMs});
 const log=(n,notes)=>commit(d=>{E.start(d,R,n,false,1000000);E.finish(d,1300000);d.done[n].notes=notes});
 return {w,a,state,commit,log,store,E,lock};
}
module.exports=async function run({query,tmp,q}){
 const w=world(),R=w.HSBookRegistry,C=w.HSArqContracts;
 const h=await require("./arq01b1-http").create({query,registry:R,validateRecord:w.HSSyncRecovery.record,labBundle:source+"\n"+fs.readFileSync(path.join(__dirname,"arq01b1-browser-fixture.js"),"utf8")});
 let passes=0;const pass=n=>{passes++;console.log("ARQ PASS "+n)};
 const make=(name,token,owner,lock,timeout)=>device(storage(path.join(tmp,name+".json")),h.transport(token),owner,lock,timeout);
 const token=h.issue("hs_a"),tokenB=h.issue("hs_b"),legacy=h.issue("hs_a_legacy");
 const count=()=>h.calls.filter(x=>x.operation==="pushLog").length;
 try{
  let units=0;for(const b of R.list())for(const u of b.units){const r=C.unit(R,b.slug,u.index,u.id);assert.equal(r.playlistKey,b.slug+":"+u.index);assert.equal(R.unitById(b.slug,u.id).index,u.index);units++}
  assert.equal(units,67);assert.equal(R.unit("descent-of-angels",1).id,"prelude");assert.equal(R.unit("descent-of-angels",25).id,"aftermath");assert.throws(()=>C.unit(R,book,1,"wrong"));pass("67 unit identities and playlist keys");
  const a=make("a",token);a.log(1,"first");assert((await a.a.push(1,null)).ok);assert.equal(a.state.done[1].cloudSynced,true);
  assert.equal(JSON.parse(a.store.getItem("journal")).receipts[JSON.stringify(["synthetic-a",book,1])].revision,"1");pass("engine -> disk -> HTTP -> PostgreSQL -> atomic receipt");
  a.log(2,"lost");h.dropNext();let before=count();assert.equal((await a.a.push(2,null)).ok,false);
  const pending=Object.values(JSON.parse(a.store.getItem("journal")).pending)[0];assert(pending.operationId);assert.equal(count(),before+1);
  const restarted=make("a",token);assert.equal((await restarted.a.push(2,null)).code,"verification-required");assert((await restarted.a.verify(2)).ok);assert.equal(count(),before+1);assert.equal(restarted.state.done[2].notes,"lost");pass("lost HTTP socket after commit; durable operation ID and reopened disk; no replay");
  const t=make("timeout",token,undefined,undefined,100);t.log(3,"timeout");h.delayNext(500);before=count();const result=await t.a.push(3,null);assert.equal(result.code,"timeout");await new Promise(r=>setTimeout(r,1000));const afterTimeout=make("timeout",token);const verified=await afterTimeout.a.verify(3);assert(verified.ok,JSON.stringify(verified));assert.equal(count(),before+1);pass("timeout after committed effect recovered by receipt");
  const b=make("b",tokenB,"synthetic-b");b.log(1,"different reader");assert((await b.a.push(1,null)).ok);
  const foreign=await h.transport(tokenB)({operation:"pullLogs",payload:{owner_hash:"synthetic-a",book_slug:book,chapter:2,operationId:pending.operationId}});assert.equal(foreign.status,403);
  const hidden=await h.transport(tokenB)({operation:"pullLogs",payload:{owner_hash:"synthetic-b",book_slug:book,chapter:2,operationId:pending.operationId}});assert.equal(hidden.status,404);pass("two readers and receipt isolation");
  const d1=make("device1",token),d2=make("device2",token);d1.log(4,"device 1");d2.log(4,"device 2");
  const pair=await Promise.all([d1.a.push(4,null),d2.a.push(4,null)]);assert.equal(pair.filter(x=>x.ok).length,1);const loser=pair[0].ok?d2:d1;const winner=pair[0].ok?d1:d2;const conflict=await loser.a.review(4);assert.equal(conflict.current.local.notes,loser.state.done[4].notes);assert.equal(conflict.current.remote.payload.notes,winner.state.done[4].notes);assert(conflict.pending);assert.notEqual(loser.state.done[4].notes,winner.state.done[4].notes);pass("two devices race; divergent logs retained");
  const x=make("reopen",token);x.log(5,"preserve");assert((await x.a.push(5,null)).ok);x.commit(d=>x.E.reopen(d,5,1400000));assert((await x.a.push(5,"1","reopen")).ok);
  const stale=make("stale",token);stale.log(5,"stale");assert.equal((await stale.a.push(5,"1")).code,"conflict");assert.equal((await stale.a.review(5)).current.remote.payload.notes,"preserve");
  x.commit(d=>{x.E.cancel(d);d.done[5].cloudSynced=false});assert.equal(x.state.done[5].notes,"preserve");assert((await x.a.push(5,"2","complete")).ok);assert.equal(x.state.done[5].cloudSynced,true);
  x.commit(d=>x.E.reopen(d,5,1500000));assert((await x.a.push(5,"3","reopen")).ok);x.commit(d=>{x.E.resume(d,1600000);x.E.finish(d,1660000)});assert((await x.a.push(5,"4","complete")).ok);assert.equal(x.state.done[5].notes,"preserve");pass("reopen, stale conflict, cancel compensation, explicit complete");
  const old=await h.transport(legacy)({operation:"pushLog",payload:{owner_hash:"synthetic-a",book_slug:book,chapter:6,operationId:"legacy",action:"save",expectedRevision:null,payload:{minutes:5}}});assert.equal(old.status,403);pass("legacy HTTP denied");
  const lock=mutex(),tab1=make("tab",token,undefined,lock);tab1.log(7,"tabs");const tab2=make("tab",token,undefined,lock);h.dropNext();before=count();const jobs=await Promise.all([tab1.a.push(7,null),tab2.a.push(7,null)]);assert(jobs.every(x=>!x.ok));assert.equal(count(),before+1);assert((await tab2.a.verify(7)).ok);pass("two cooperating instances share durable journal and lock");
  const huge=make("big",token);huge.log(8,"big");assert((await huge.a.push(8,null)).ok);q("UPDATE hs_lab.reading_logs SET revision=9007199254740993 WHERE owner_hash='synthetic-a' AND book_slug='"+book+"' AND chapter=8");
  const fresh=make("big-new",token);fresh.log(8,"new");const high=await fresh.a.push(8,"9007199254740993");assert(high.ok);assert.equal(high.revision,"9007199254740994");assert.equal((await fresh.a.push(8,"01")).code,"revision-required");pass("bigint preserved above MAX_SAFE_INTEGER");
  const tam=make("tamper",token);tam.log(9,"tampered receipt");const wrong=device(tam.store,async r=>{const res=await h.transport(token)(r);if(res.data?.operationId)res.data.operationId="wrong";return res});assert.equal((await wrong.a.push(9,null)).code,"verification-required");assert.equal(wrong.state.done[9].cloudSynced,false);const stored=tam.store.getItem("journal"),callsBeforeVerify=count();
  const divergent=device(tam.store,async r=>{const res=await h.transport(token)(r);if(res.data?.intent)res.data.intent.payload={...res.data.intent.payload,minutes:999};return res});
  assert(!(await divergent.a.verify(9)).ok);assert.equal(tam.store.getItem("journal"),stored);assert.equal(count(),callsBeforeVerify);
  const safe=make("tamper",token);assert((await safe.a.verify(9)).ok);assert.equal(count(),callsBeforeVerify);pass("wrong receipt ID and divergent intent rejected, correct durable receipt recovered");
  const pr=C.projection(R,restarted.state,book,0);assert.equal(pr.authorizedPrefix,0);assert.equal(pr.capabilities.music,false);assert.equal(pr.capabilities.archive,false);assert.throws(()=>C.contentRef(R,{readerId:"synthetic-a",bookSlug:book,sequenceIndex:1,unitId:"wrong",kind:"music",editorialVersion:"e1",shellBuild:"s1",authEpoch:0}));pass("narrative contract deny default");
  const pulled=make("pulled",token);const imported=await pulled.a.pull();assert(imported.ok);assert.equal(pulled.state.done[2].notes,"lost");assert.equal(pulled.state.done[8].notes,"new");pass("single SQL snapshot pull through HTTP");
  const absent=make("absent",token);absent.log(10,"not sent");const unavailable=device(absent.store,async()=>{throw Error("offline")});before=count();assert(!(await unavailable.a.push(10,null)).ok);const again=make("absent",token);assert.equal((await again.a.verify(10)).status,404);assert.equal((await again.a.push(10,null)).code,"verification-required");assert.equal(count(),before);pass("missing receipt does not permit retry");
  const oldJournal=make("oldJournal",token);oldJournal.log(11,"legacy pending");oldJournal.store.setItem("journal",JSON.stringify({version:1,pending:{[JSON.stringify(["synthetic-a",book,11])]:{payload:{minutes:5},expectedRevision:null}},conflicts:{},reopened:{}}));before=count();assert(!(await oldJournal.a.push(11,null)).ok);assert.equal(count(),before);pass("v1 journal requires explicit migration");
  before=count();h.delayNext(8000);
  await new Promise((resolve,reject)=>{
   const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01b1-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});
   const timer=setTimeout(()=>{child.kill();reject(Error("browser timeout"))},90000);
   child.on("error",e=>{clearTimeout(timer);reject(e)});
   child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("browser exit "+code))});
   child.stdin.end(JSON.stringify({origin:h.origin,token,profile:path.join(tmp,"arq-browser")}));
  });
  assert.equal(count(),before+1);pass("actual two Edge tabs and full browser restart over real HTTP bridge");
  assert.equal(passes,16);console.log("ARQ01B1 HTTP POSTGRES PASS "+passes+"/16");
 }finally{await h.close()}
};
