"use strict";
// Loaded exclusively by the disposable PostgreSQL runner. No external profile, DSN or URL.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {randomUUID}=require("node:crypto");
const copy=x=>JSON.parse(JSON.stringify(x));
function memory(){
 const values=new Map();
 return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
}
function mutex(){
 let tail=Promise.resolve();
 return (_,fn)=>{const task=tail.then(fn);tail=task.catch(()=>{});return task};
}
module.exports=async function run({query}){
 const w={},runtime={window:w,AbortController,setTimeout,clearTimeout};
 const code=["arq-contracts","integration-contracts","sync-conflict-recovery","consolidated-sync"]
  .map(name=>fs.readFileSync(path.join(__dirname,"../../scripts",name+".js"),"utf8")).join("\n");
 vm.runInNewContext(require("./build").domain()+"\n"+code,runtime);
 const R=w.HSBookRegistry,api=w.HSLegionLocal;
 const http=await require("../../tests/labs/m02d4a/arq01b1-http").create({query,registry:R,validateRecord:w.HSSyncRecovery.record});
 const token=http.issue("hs_a"),second=http.issue("hs_b");
 function reader(storage=memory()){
  const lock=mutex();
  return api.create({storage,uuid:randomUUID,locks:{request:(key,_,fn)=>lock(key,fn)}});
 }
 function mirror(profile,credential=token,owner="synthetic-a",journal=memory()){
  const identity=w.HSArqContracts.identity(owner);
  const state=copy(profile.reading);
  // Isolate sync receipts from the local format, which must never claim cloud confirmation.
  const commit=fn=>w.HSPersistence.transact(journal,"mirror",state,w.HSBooks,fn);
  const sync=w.HSConsolidatedSync.create({storage:journal,storageKey:"journal",lock:mutex(),
   transport:http.transport(credential),state,registry:R,persistence:w.HSPersistence,commit,
   isLocalCurrent:()=>true,owner:()=>identity.readerId,protocol:2,newOperationId:randomUUID});
  return {state,sync};
 }
 const source=reader(),book="legion",id="p2-ch03",unit=R.unitById(book,id).index;
 const run=async(name,...args)=>assert.equal(await source.command(name,book,id,source.token(),...args),true,name);
 try{
  await run("selectUnit");await run("start");await run("pause","synthetic note");
  const paused=source.exportBackup();
  const resumed=memory();await reader(resumed).restoreBackup(paused);
  assert.equal(reader(resumed).snapshot().flow.session.paused,true);
  await run("finish");await run("note","synthetic note",{peak:"Adequada",transitions:"Naturais"});
  const original=source.exportBackup(),snapshot=api.parse(original),journal=memory();
  const a=mirror(snapshot,token,"synthetic-a",journal);
  http.dropNext();
  assert.equal((await a.sync.push(unit,null)).ok,false);
  const retry=mirror(snapshot,token,"synthetic-a",journal);
  assert.equal((await retry.sync.push(unit,null)).code,"verification-required");
  assert.equal((await retry.sync.verify(unit)).ok,true);
  assert.equal(http.calls.filter(c=>c.operation==="pushLog").length,1);
  const empty=api.fresh(randomUUID());
  const target=mirror(empty);
  assert.equal((await target.sync.pull()).added,1);
  assert.equal(target.state.done[unit].notes,"synthetic note");
  assert.equal(target.state.done[unit].peak,"Adequada");
  assert.equal(target.state.done[4],undefined);
  assert.equal((await mirror(empty,second,"synthetic-b").sync.pull()).added,0);
  assert.equal((await mirror(empty,second).sync.pull()).status,403);
  // Round trip verified fields only. Never synthesize a remote receipt on the local client.
  const projected=copy(empty);
  const recovered={...copy(w.HSSyncRecovery.record(target.state.done[unit])),cloudSynced:false};
  projected.reading.books[book].done[unit]=projected.reading.done[unit]=recovered;
  projected.revision++;
  const dest=memory();await reader(dest).restoreBackup(JSON.stringify(projected));
  assert.deepEqual(copy(reader(dest).history()[0].record),copy(snapshot.reading.done[unit]));
  await assert.rejects(reader(dest).restoreBackup(original));
  const conflict=mirror(snapshot);
  conflict.state.done[unit].notes="different";
  assert.equal((await conflict.sync.push(unit,null)).code,"conflict");
  assert((await conflict.sync.review(unit)).current);
  assert.equal(source.exportBackup(),original);
  await run("reopen");
  const reopen=mirror(api.parse(source.exportBackup()),token,"synthetic-a",journal);
  assert.equal((await reopen.sync.push(unit,"1","reopen")).revision,"2");
  assert.equal((await mirror(empty).sync.pull()).added,0);
  await run("finish","corrected");
  const final=mirror(api.parse(source.exportBackup()),token,"synthetic-a",journal);
  assert.equal((await final.sync.push(unit,"2","complete")).revision,"3");
  const check=mirror(empty);assert.equal((await check.sync.pull()).added,1);
  assert.equal(check.state.done[unit].notes,"corrected");
  assert.equal(JSON.parse(source.exportBackup()).reading.done[unit].cloudSynced,false);
  console.log("ARCHIVUM PASS: paused restore, identity, lost acknowledgement, readback, pull, isolated restore, conflict, reopen and re-completion");
 }finally{await http.close()}
};
