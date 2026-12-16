"use strict";
// Isolated real-browser test of the production backup module; no external services.
// Node 22+ with native WebSocket; set HS_BROWSER to an installed Chromium executable.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http"),{spawn}=require("node:child_process"),assert=require("node:assert/strict");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const html=read("index.html"),save=html.slice(html.indexOf("function save(){"),html.indexOf("function status(c)"));
assert.match(save,/HSPersistence\.save/);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-m01c-")),downloads=path.join(tmp,"downloads");fs.mkdirSync(downloads);
const browser=process.env.HS_BROWSER||"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
assert(fs.existsSync(browser),"Set HS_BROWSER to installed Chromium/Edge");
const fixture=String.raw`<!doctype html><meta charset="utf-8"><div data-view-panel="settings"></div>
<script src="/registry.js"></script><script src="/state.js"></script><script src="/persistence.js"></script><script>
const KEY="hs-m01c-synthetic";
let state=HSPersistence.load(localStorage,KEY,{spotify:{accessToken:"SYNTH_GLOBAL",playlists:{fake:{id:"fake-id"}}},cloud:{token:"SYNTH_CLOUD"}},HSBooks);
let failRender=false;function render(){if(failRender)throw Error("synthetic render error")}
</script><script src="/save.js"></script><script src="/backup.js"></script>`;
const routes={"/":fixture,"/registry.js":read("scripts/book-registry.js"),"/state.js":read("scripts/book-state.js"),"/persistence.js":read("scripts/local-persistence.js"),"/save.js":save,"/backup.js":read("scripts/book-backup.js")};
const server=http.createServer((req,res)=>{const body=routes[req.url];res.writeHead(body===undefined?404:200,{"Content-Type":req.url==="/"?"text/html; charset=utf-8":"application/javascript; charset=utf-8","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'none'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'"});res.end(body||"")});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){for(let i=0;i<150;i++){const v=await fn();if(v)return v;await sleep(100)}throw Error("timeout: "+label)}
let proc,ws;
async function main(){
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const url="http://127.0.0.1:"+server.address().port+"/";
 proc=spawn(browser,["--headless=new","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--disable-features=Translate,OptimizationHints,MediaRouter","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+path.join(tmp,"profile"),"about:blank"],{stdio:"ignore",windowsHide:true});
 const port=await until(()=>{try{return fs.readFileSync(path.join(tmp,"profile","DevToolsActivePort"),"utf8").split(/\r?\n/)[0]}catch{return null}},"browser port");
 const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 ws=new WebSocket(tabs.find(t=>t.type==="page").webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true})});
 let id=0;const pending=new Map();let dialog=true;
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(JSON.stringify(m.error))):r(m.result)}else if(m.method==="Page.javascriptDialogOpening"){send("Page.handleJavaScriptDialog",{accept:dialog}).catch(console.error)}});
 function send(method,params={}){return new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error("CDP timeout "+method))},15000).unref()})}
 async function ev(expression){const r=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||JSON.stringify(r.exceptionDetails));return r.result.value}
 async function ready(){await until(async()=>{try{return await ev("!!document.querySelector('#hsImportApply')")}catch{return false}},"fixture ready")}
 async function upload(payload){const file=path.join(tmp,"input.json");fs.writeFileSync(file,typeof payload==="string"?payload:JSON.stringify(payload));const {root:doc}=await send("DOM.getDocument");const {nodeId}=await send("DOM.querySelector",{nodeId:doc.nodeId,selector:"#hsImportLogs"});await send("DOM.setFileInputFiles",{nodeId,files:[file]});await until(()=>ev("document.querySelector('#hsImportPreview').textContent.includes('Prévia validada') || document.querySelector('#hsImportPreview').textContent.includes('Backup recusado')"),"preview");}
 await send("Page.enable");await send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:downloads});await send("Page.navigate",{url});await ready();
 const slugs=await ev("[HSBooks.IV,HSBooks.V,HSBooks.VI]");const [iv,v,vi]=slugs;
 await ev("state.done[1]={minutes:12,notes:'keep',trackFeedback:[{uri:'spotify:track:fake',verdict:'fit',password:'SYNTH_NESTED'}],musicTelemetry:{readDurationMs:720000,lastSpotifyProgress:{playlistId:'fake-id',token:'SYNTH_PROGRESS'}}};state.active={chapter:4,paused:true,elapsedMs:123};state.books[HSBooks.V].done[2]={minutes:21,notes:'other book'};state.books[HSBooks.VI].pendingReopens={3:{record:{minutes:8}}};save()");
 const original=await ev("JSON.stringify(state)"),disk=await ev("localStorage.getItem(KEY)");
 await ev("document.querySelector('#hsExportLogs').click()");
 const file=await until(()=>fs.readdirSync(downloads).find(x=>x.endsWith(".json")),"real download");
 const raw=fs.readFileSync(path.join(downloads,file),"utf8"),backup=JSON.parse(raw);
 assert(!raw.includes("SYNTH_"));assert.equal(backup.books[iv].done[1].notes,"keep");assert.equal(backup.books[iv].done[1].trackFeedback[0].verdict,"fit");assert.equal(backup.books[v].done[2].minutes,21);assert.equal(backup.books[iv].active.elapsedMs,123);assert.equal(await ev("JSON.stringify(state)"),original);console.log("PASS real JSON download, nested privacy, reading fields, no mutation");
 // Restore exported file into an independent synthetic receiving state.
 await ev("state=HSBooks.migrate({done:{1:{minutes:99,notes:'receiver keep'}}});save();document.querySelector('#hsImportPreview').textContent='waiting'");
 await upload(raw);dialog=false;await ev("document.querySelector('#hsImportApply').click()");assert.equal(await ev("state.books[HSBooks.V].done[2]===undefined"),true);
 dialog=true;await ev("document.querySelector('#hsImportApply').click()");assert.equal(await ev("state.done[1].notes"),"receiver keep");assert.equal(await ev("state.books[HSBooks.V].done[2].minutes"),21);console.log("PASS actual file upload, preview, cancel and exported-file roundtrip");
 // Reset to original fixture for failure/retry.
 await ev("state=JSON.parse("+JSON.stringify(original)+");save();document.querySelector('#hsImportPreview').textContent='waiting';document.querySelector('#hsImportLogs').value=''");
 const payload={schemaVersion:3,books:{[iv]:{done:{1:{minutes:999},2:{minutes:10,token:"SYNTH_IMPORT"}}},[v]:{done:{3:{minutes:30}}},[vi]:{done:{3:{minutes:99},4:{minutes:40}}}}};
 const before=await ev("JSON.stringify(state)"),beforeDisk=await ev("localStorage.getItem(KEY)");await upload(payload);
 assert.equal(await ev("JSON.stringify(state)"),before);
 await ev("window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('synthetic quota','QuotaExceededError')}");
 await ev("document.querySelector('#hsImportApply').click()");
 assert.match(await ev("document.querySelector('#hsImportPreview').textContent"),/Falha/);assert.equal(await ev("JSON.stringify(state)"),before);assert.equal(await ev("localStorage.getItem(KEY)"),beforeDisk);console.log("PASS quota exception preserves complete memory and real localStorage");
 await ev("Storage.prototype.setItem=window.originalSetItem;document.querySelector('#hsImportApply').click()");
 assert.equal(await ev("state.done[1].notes"),"keep");assert.equal(await ev("state.done[2].minutes"),10);assert.equal(await ev("state.books[HSBooks.V].done[3].minutes"),30);assert.equal(await ev("state.books[HSBooks.VI].done[4].minutes"),40);assert.equal(await ev("state.books[HSBooks.VI].done[3]===undefined"),true);assert.equal(await ev("localStorage.getItem(KEY).includes('SYNTH_IMPORT')"),false);assert.equal(await ev("state.active.elapsedMs"),123);
 await send("Page.reload");await ready();assert.equal(await ev("state.done[2].minutes"),10);assert.equal(await ev("state.books[HSBooks.V].done[3].minutes"),30);assert.equal(await ev("state.active.elapsedMs"),123);assert.equal(await ev("state.spotify.playlists.fake.id"),"fake-id");console.log("PASS retry, multiple books, reopened guard, credentials omitted, reload");
 await ev("document.querySelector('#hsImportPreview').textContent='waiting';document.querySelector('#hsImportLogs').value=''");await upload(payload);assert.equal(await ev("document.querySelector('#hsImportApply').disabled"),true);console.log("PASS repeated import adds no duplicates");
 const invalidBefore=await ev("JSON.stringify(state)");await ev("document.querySelector('#hsImportPreview').textContent='waiting';document.querySelector('#hsImportLogs').value=''");await upload("{");assert.match(await ev("document.querySelector('#hsImportPreview').textContent"),/recusado/);assert.equal(await ev("JSON.stringify(state)"),invalidBefore);console.log("PASS malformed JSON rejected");
 console.log("M01C BROWSER PASS 6/6");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(ws)ws.close();if(proc)proc.kill();server.close();await sleep(300);try{fs.rmSync(tmp,{recursive:true,force:true})}catch{console.log("Disposable profile remains at "+tmp)}});
