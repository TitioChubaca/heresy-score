"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const src=n=>fs.readFileSync(path.join(__dirname,"../../../scripts",n+".js"),"utf8");
const modules=["book-registry","book-state","local-persistence","reading-engine","integration-contracts","sync-conflict-recovery","consolidated-sync","arq-contracts","spotify-operation-safety"];
const source=modules.map(n=>src(n)).join("\n")+"\n"+read("arq01b3-policy.js")+"\n"+read("arq01b2-backup.js")+"\n"+read("arq01c1-profile.js")+"\n"+read("arq01c2-cutover.js");
function world(){const w={};vm.runInNewContext(source,{window:w,AbortController,setTimeout,clearTimeout});return w}
function memory(initial={}){const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const book="flight-of-the-eisenstein";
function device(w,store,transport,owner="synthetic-a"){
 const R=w.HSBookRegistry,B=w.HSBooks,P=w.HSPersistence,E=w.HSReadingEngine,state=P.load(store,"reading",{activeBookSlug:book},B);let baseline=store.getItem("reading"),tail=Promise.resolve(),fail=false;
 const current=()=>baseline===store.getItem("reading");
 const commit=fn=>{if(fail||!current())throw Error("failed commit");const r=P.transact(store,"reading",state,B,fn);baseline=store.getItem("reading");return r};
 const a=w.HSConsolidatedSync.create({storage:store,storageKey:"journal",lock:(_,fn)=>{const x=tail.then(fn);tail=x.catch(()=>{});return x},transport,state,registry:R,persistence:P,commit,isLocalCurrent:current,owner:()=>owner,protocol:2,newOperationId:()=>crypto.randomUUID(),timeoutMs:5000});
 return {state,a,commit,fail:v=>fail=v,log(n,notes){commit(d=>{E.start(d,R,n,false,1000000);E.finish(d,1300000);d.done[n].notes=notes;d.done[n].sceneMarkers=[{kind:"need-action",elapsedMs:123,at:"2026-01-01T00:00:00.000Z"}]})}};
}
module.exports=async({query,tmp,q})=>{
 const w=world(),R=w.HSBookRegistry,V=w.HSSyncRecovery;
 const html=n=>({type:"text/html; charset=utf-8",body:read(n)}),js=body=>({type:"text/javascript; charset=utf-8",body});
 // Strip the pre-existing personal rating seed from the neutral demo bundle only. No state migration.
 const neutral=source.replace('if(!b.rating)b.rating={value:3,max:5,unit:"Dreadnoughts",source:"reader-confirmed 2026-11-20"};','').replace('const defaults=new Map([[IV,"completed"],[V,"completed"],[VI,"not-started"]]);','const defaults=new Map();');
 assert(!neutral.includes("reader-confirmed 2026-11-20"));
 const assets={"/demo":html("arq01b2-demo.html"),"/demo.js":js(neutral+"\n"+read("arq01b2-client.js")),"/view":html("arq01b2-view.html"),"/view.js":js(read("arq01b2-ux-contract.js")+"\n"+read("arq01b2-theme-policy.js")+"\n"+read("arq01b2-view.js")),"/theme.css":{type:"text/css; charset=utf-8",body:read("arq01b2-theme.css")},"/manifest.json":{type:"application/json",body:JSON.stringify({name:"Heresy Score lab",books:R.list().map(b=>({id:b.slug,units:b.units.map(u=>({id:u.id,index:u.index}))}))})},"/app.webmanifest":{type:"application/manifest+json",body:JSON.stringify({id:"/demo",name:"Heresy Score - laboratorio v0.20",short_name:"Heresy Lab",start_url:"/demo",scope:"/",display:"standalone",background_color:"#0d1510",theme_color:"#17231a",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}]})},"/icon-192.png":{type:"image/png",body:fs.readFileSync(path.join(__dirname,"arq01c1-icon-192.png"))},"/icon-512.png":{type:"image/png",body:fs.readFileSync(path.join(__dirname,"arq01c1-icon-512.png"))},"/demo-sw.js":js(read("arq01b2-sw.js"))};
 const authority=require("./arq01b2-authority").create({assets});
 // R3 test-only network cut: no request reaches the authority or SQL bridge while offline.
 const standalone=process.env.HS_R3_STANDALONE==="1",c3=process.env.HS_ARQ01C3==="1";let offline=false,blocked=0,passed=0;
 const narrative=standalone?async args=>{
  const {req,reply}=args;
  if(req.method==="POST"&&["/r3-network/off","/r3-network/on","/r3-network/status"].includes(req.url)&&req.headers["x-lab-control"]===authority.control){
   if(req.url.endsWith("/off"))offline=true;
   if(req.url.endsWith("/on"))offline=false;
   reply(200,{offline,blocked,passed});return true;
  }
  if(offline){blocked++;req.socket.destroy();return true}
  passed++;return authority.handler(args)
 }:authority.handler;
 const h=await require("./arq01b1-http").create({query,registry:R,validateRecord:V.record,narrative:c3?async args=>{
  const {req,reply}=args;
  if(req.method==="POST"&&req.headers["x-lab-control"]===authority.control&&["/c3-drop","/c3-delay","/c3-timeout","/c3-count"].includes(req.url)){
   if(req.url==="/c3-drop")h.dropNext();if(req.url==="/c3-delay")h.delayNext(2500);if(req.url==="/c3-timeout")h.delayNext(11000);
   const pushes=h.calls.filter(x=>x.operation==="pushLog");reply(200,{pushes:pushes.length,intents:new Set(pushes.map(x=>x.operationId)).size});return true;
  }
  return narrative(args)
 }:narrative});
 const token=h.issue("hs_a"),tokenB=h.issue("hs_b"),legacy=h.issue("hs_a_legacy");
 const req=async(route,data,credential=token)=>{const r=await fetch(h.origin+route,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+credential},body:JSON.stringify(data)});return {status:r.status,data:await r.json()}};
 const payload=e=>JSON.parse(Buffer.from(e.body,"base64url"));
 const pass=s=>console.log("B2 PASS "+s);
 try{
  // Isolate B2 records from the previous B1 suite by using book VI and V.
  const bookVI="descent-of-angels",bookV="fulgrim";
  // B1 and original SQL may have populated these books; reset only the disposable cluster under runner admin.
  q("TRUNCATE hs_lab.receipts,hs_lab.reading_logs");
  if(c3){
   const config={origin:h.origin,token,tokenB,control:authority.control,profile:path.join(tmp,"c3-browser"),captures:path.join(__dirname,"../../../docs/arq01c3-captures")};
   fs.mkdirSync(config.captures,{recursive:true});
   await new Promise((resolve,reject)=>{const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01c3-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});const timer=setTimeout(()=>{child.kill();reject(Error("C3 browser timeout"))},180000);child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("C3 browser exit "+code))});child.stdin.end(JSON.stringify(config))});
   assert.equal(h.calls.filter(x=>x.operation==="pushLog").length,2,"one committed write per unit, no replay");
   assert.equal(+q("SELECT count(*) FROM hs_lab.reading_logs","hs_b"),2);
   assert.equal(+q("SELECT count(*) FROM hs_lab.receipts","hs_b"),2);
   console.log("C3 SERVER PASS 2 CAS writes, 2 rows, 2 receipts, no replay");return;
  }
  if(standalone){
   const config={origin:h.origin,tokenB,control:authority.control,tmp,authenticated:true};
   await new Promise((resolve,reject)=>{const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01c2r2-standalone.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});const timer=setTimeout(()=>{child.kill();reject(Error("R3 standalone probe timeout"))},180000);child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("R3 standalone probe exit "+code))});child.stdin.end(JSON.stringify(config))});
   console.log("R3 targeted standalone fixture finished");return;
  }
  const store=memory(),d=device(w,store,h.transport(token));
  d.log(1,"confirmed");assert((await d.a.push(1,null)).ok);
  d.log(2,"uncertain");h.dropNext();d.fail(true);assert(!(await d.a.push(2,null)).ok);d.fail(false);
  assert((await d.a.verify(2)).ok);
  d.log(3,"commit failure");d.fail(true);const failed=await d.a.push(3,null);assert.equal(failed.code,"local-commit-failed");d.fail(false);
  const count=h.calls.filter(x=>x.operation==="pushLog").length;
  const other=device(w,memory(),h.transport(token));other.log(3,"conflict");assert.equal((await other.a.push(3,null)).code,"conflict");
  const restarted=device(w,store,h.transport(token));assert((await restarted.a.verify(3)).ok);
  assert.equal(h.calls.filter(x=>x.operation==="pushLog").length,count+1);
  pass("lost response, failed local commit, restart and conflict without replay");
  restarted.log(4,"pending backup");h.dropNext();assert(!(await restarted.a.push(4,null)).ok);
  const journal=restarted.a.inspectJournal(),backup=require("./arq01b2-backup").create({registry:R,projectRecord:V.record,validateJournal:(j,owner)=>device(w,memory({journal:JSON.stringify(j)}),async()=>{throw Error("network denied")},owner).a.inspectJournal()});
  // preserve active session and suspended log; use same reading state and journal.
  restarted.commit(s=>{w.HSReadingEngine.start(s,R,5,true,1500000);s.active.sceneMarkers=[{kind:"need-calm",elapsedMs:50}];s.books[book].pendingReopens={6:{record:{minutes:7,notes:"suspended"},reopenedAt:"2026-01-01T00:00:00.000Z"}};s.books[book].rating={value:4,max:5,unit:"synthetic",source:"fixture"};s.cloud={token:"SYNTH_SECRET"}});
  const snap=backup.exportSnapshot("synthetic-a",restarted.state,journal);assert(!JSON.stringify(snap).includes("SYNTH_SECRET"));assert.equal(snap.reading.active.sceneMarkers[0].elapsedMs,50);assert.equal(snap.reading.books[book].pendingReopens[6].record.notes,"suspended");
  const file=path.join(tmp,"b2-restore.json");assert.throws(()=>backup.restoreSnapshot(snap,"synthetic-a",{read:()=>null,replace:()=>{throw Error("quota")}}));assert(!fs.existsSync(file));
  assert.throws(()=>backup.restoreSnapshot(snap,"synthetic-b",{read:()=>null,replace:()=>{}}));
  backup.restoreSnapshot(snap,"synthetic-a",{read:()=>fs.existsSync(file)?fs.readFileSync(file):null,replace:x=>{fs.writeFileSync(file+".tmp",JSON.stringify(x));fs.renameSync(file+".tmp",file)}});
  assert.throws(()=>backup.restoreSnapshot(snap,"synthetic-a",{read:()=>true,replace:()=>{}}));
  const disk=JSON.parse(fs.readFileSync(file,"utf8")),restored=device(w,memory({reading:JSON.stringify(disk.reading),journal:JSON.stringify(disk.journal)}),h.transport(token));
  const before=h.calls.filter(x=>x.operation==="pushLog").length;assert((await restored.a.verify(4)).ok);assert.equal(h.calls.filter(x=>x.operation==="pushLog").length,before);assert.equal(restored.state.active.sceneMarkers[0].elapsedMs,50);assert.equal(restored.state.done[1].sceneMarkers[0].elapsedMs,123);
  const c=other.a.inspectJournal();const conflictSnap=backup.exportSnapshot("synthetic-a",other.state,c);assert(Object.keys(conflictSnap.journal.conflicts).length===1);assert(Object.keys(conflictSnap.journal.pending).length===1);
  let restoredConflict=null;backup.restoreSnapshot(conflictSnap,"synthetic-a",{read:()=>restoredConflict,replace:x=>restoredConflict=x});
  const cd=device(w,memory({reading:JSON.stringify(restoredConflict.reading),journal:JSON.stringify(restoredConflict.journal)}),async()=>{throw Error("unexpected network")});
  const cr=await cd.a.review(3);assert(cr.pending);assert.equal(cr.current.local.notes,"conflict");assert.equal(cr.current.remote.payload.notes,"commit failure");
  pass("backup validated journal/receipt/pending/conflict and session; empty destination atomic restore; no replay");
  const g=payload((await req("/grant",{})).data);assert.equal(g.books[book].prefix,4);assert.equal(g.books[book].music,5);assert.equal((await req("/package",{book,index:5,kind:"narrative",epoch:g.epoch})).status,403);assert.equal((await req("/package",{book,index:5,kind:"music",epoch:g.epoch})).status,200);
  assert.equal((await req("/grant",{},legacy)).status,401);const gb=payload((await req("/grant",{},tokenB)).data);assert.equal(gb.books[book].prefix,0);assert.equal((await req("/package",{book,index:1,kind:"narrative",epoch:gb.epoch},tokenB)).status,403);
  pass("same identity SQL confirmation, prefix, separate musical preparation, legacy and reader isolation");
  // Reopen confirmed unit 4 using engine and CAS on separate device with the current log from server.
  const reopen=device(w,memory(),h.transport(token));assert((await reopen.a.pull()).ok);reopen.commit(s=>w.HSReadingEngine.reopen(s,4,1500000));assert((await reopen.a.push(4,"1","reopen")).ok);
  const after=payload((await req("/grant",{})).data);assert.equal(after.books[book].prefix,3);assert.equal((await req("/package",{book,index:4,kind:"narrative",epoch:after.epoch})).status,403);
  assert.equal((await req("/reconcile",{lease:(await req("/grant",{})).data})).status,200);
  pass("confirmed tombstone reduces grant; no max-index authorization");
  // browser scenario uses B's empty identity, with real engine transition and same bridge.
  const config={origin:h.origin,token,tokenB,control:authority.control,profile:path.join(tmp,"b2-browser"),captures:path.join(__dirname,"../../../docs/arq01b2-captures")};
  fs.mkdirSync(config.captures,{recursive:true});
  await new Promise((resolve,reject)=>{const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01b2-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});const timer=setTimeout(()=>{child.kill();reject(Error("browser timeout"))},180000);child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("browser exit "+code))});child.stdin.end(JSON.stringify(config));});
  pass("integrated browser tests");
  if(process.env.HS_ARQ01B3==="1")await require("./arq01b3-run")({w,device,memory,h,authority,token,tokenB,tmp,source,book});
  if(process.env.HS_ARQ01C1==="1")await require("./arq01c1-run")({w,device,memory,h,authority,token,tokenB,tmp,source,book});
  if(process.env.HS_ARQ01C2==="1")await require("./arq01c2-run")({w,device,memory,h,authority,token,tokenB,legacy,tmp,source,book});
 }finally{await h.close()}
};
