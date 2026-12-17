"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http"),{spawn}=require("node:child_process"),assert=require("node:assert/strict");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-m02d3c-")),profile=path.join(tmp,"profile");
const browser=process.env.HS_BROWSER||"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const modules=["book-registry","book-state","local-persistence","integration-contracts","sync-conflict-recovery","consolidated-sync"];
function boot(){
 const KEY="synthetic-reading",JOURNAL="synthetic-journal";
 let state=HSPersistence.load(localStorage,KEY,{activeBookSlug:HSBooks.VI,spotify:{playlists:{"descent-of-angels:1":{id:"synthetic-playlist"}}}},HSBooks);
 let baseline=localStorage.getItem(KEY);
 window.transportMode="lost";window.calls=0;
 function commit(fn){
  if(localStorage.getItem(KEY)!==baseline)throw Error("stale tab state");
  HSPersistence.transact(localStorage,KEY,state,HSBooks,fn);baseline=localStorage.getItem(KEY);
 }
 window.log=notes=>commit(d=>{d.done[1]={minutes:5,notes,cloudSynced:false}});
 window.state=state;
 window.sync=HSConsolidatedSync.create({storage:localStorage,storageKey:JOURNAL,lock:(name,fn)=>navigator.locks.request(name,fn),state,registry:HSBookRegistry,persistence:HSPersistence,commit,isLocalCurrent:()=>localStorage.getItem(KEY)===baseline,owner:()=>"synthetic-owner",timeoutMs:3000,transport:async r=>{
  window.calls++;
  if(r.operation==="pushLog"){
   const row={owner_hash:r.payload.owner_hash,book_slug:r.payload.book_slug,chapter:r.payload.chapter,payload:r.payload.payload,revision:"synthetic-revision"};
   localStorage.setItem("synthetic-remote",JSON.stringify(row));
   if(window.transportMode==="lost")throw Error("synthetic lost response");
   if(window.transportMode==="hold")await new Promise(resolve=>window.release=resolve);
   return {status:200,data:{row}};
  }
  return {status:200,data:{row:JSON.parse(localStorage.getItem("synthetic-remote"))}};
 }});
 window.ready=true;
}
const fixture='<!doctype html><meta charset="utf-8">'+modules.map(x=>'<script src="/'+x+'.js"></script>').join("")+'<script>('+boot.toString()+')()</script>';
const server=http.createServer((req,res)=>{const name=req.url.slice(1).replace(/\.js$/,""),body=req.url==="/"?fixture:modules.includes(name)?read("scripts/"+name+".js"):null;res.writeHead(body===null?404:200,{"Content-Type":req.url==="/"?"text/html; charset=utf-8":"application/javascript; charset=utf-8","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'"});res.end(body||"")});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn,label){for(let i=0;i<120;i++){try{const x=await fn();if(x)return x}catch{}await sleep(100)}throw Error("timeout "+label)}
let proc,port,connections=[];
async function cdp(url){const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true})});connections.push(ws);let id=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(JSON.stringify(m.error))):r(m.result)}});function send(method,params={}){return new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error("CDP timeout "+method))},10000).unref()})}async function ev(expression){const r=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||"eval failure");return r.result.value}return {send,ev}}
async function launch(){const marker=path.join(profile,"DevToolsActivePort");try{fs.unlinkSync(marker)}catch{}proc=spawn(browser,["--headless=new","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--disable-features=Translate,OptimizationHints,MediaRouter","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore",windowsHide:true});port=await until(()=>fs.readFileSync(marker,"utf8").split(/\r?\n/)[0],"browser port");const info=await (await fetch("http://127.0.0.1:"+port+"/json/version")).json();return cdp(info.webSocketDebuggerUrl)}
async function tab(control,url){const {targetId}=await control.send("Target.createTarget",{url});const t=await until(async()=>{const list=await(await fetch("http://127.0.0.1:"+port+"/json/list")).json();return list.find(x=>x.id===targetId)},"target");const page=await cdp(t.webSocketDebuggerUrl);await until(()=>page.ev("window.ready===true"),"fixture");return page}
async function closeBrowser(control){const child=proc,exited=new Promise(r=>child.once("exit",r));control.send("Browser.close").catch(()=>{});await Promise.race([exited,sleep(10000).then(()=>{if(child.exitCode===null)throw Error("browser did not close")})]);for(const ws of connections)ws.close();connections=[];proc=null}
async function main(){
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";
 let ctl=await launch(),a=await tab(ctl,url);assert.equal(await a.ev("!!navigator.locks"),true);
 await a.ev("log('before close')");assert.equal((await a.ev("sync.push(1,null)")).code,"unavailable");assert.equal(await a.ev("state.done[1].cloudSynced"),false);
 await closeBrowser(ctl);
 ctl=await launch();a=await tab(ctl,url);assert.equal(await a.ev("state.done[1].notes"),"before close");assert.equal((await a.ev("sync.push(1,null)")).code,"verification-required");assert.equal(await a.ev("calls"),0);assert.equal((await a.ev("sync.verify(1)")).ok,true);assert.equal(await a.ev("state.done[1].cloudSynced"),true);assert.equal(await a.ev("calls"),1);console.log("PASS browser process closed and reopened: pending survives, verify without resend");
 await a.ev("log('first tab');transportMode='hold'");const b=await tab(ctl,url);
 const job=a.ev("sync.push(1,'synthetic-revision')");await until(()=>a.ev("typeof window.release==='function'"),"inflight");
 await b.ev("log('second tab')");const second=b.ev("sync.push(1,'synthetic-revision')");
 await a.ev("window.release()");assert.equal((await job).code,"local-commit-failed");assert.equal((await second).code,"verification-required");
 assert.equal(await b.ev("calls"),0);assert.equal(await b.ev("JSON.parse(localStorage.getItem('synthetic-reading')).done[1].notes"),"second tab");assert.equal(await b.ev("JSON.parse(localStorage.getItem('synthetic-reading')).done[1].cloudSynced"),false);assert.equal((await b.ev("sync.verify(1)")).code,"local-changed");console.log("PASS real two tabs: Web Locks serialize journal, stale commit rejected, newer local edit preserved");
 await closeBrowser(ctl);console.log("M02D3C BROWSER PASS 2/2");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{for(const ws of connections)ws.close();if(proc)proc.kill();server.close();await sleep(300);try{fs.rmSync(tmp,{recursive:true,force:true})}catch{console.log("Disposable profile remains at "+tmp)}});
