"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const html=read("index.html");
function extract(start,end){const a=html.indexOf(start),b=html.indexOf(end,a+start.length);assert(a>=0&&b>a);return html.slice(a,b)}
test("timer excludes paused duration and resumes with simulated clock",async()=>{
 let now=100000;const state={active:{chapter:1,startedAt:now,resumedAt:now,elapsedMs:0,paused:false},spotify:{}};
 const c={state,tryReading(fn){fn(state);return true},Date:{now:()=>now},save(){},renderNow(){},renderSpotify(){},refreshPlayer(){},toast(){},spotifyConnected:()=>false};
 vm.createContext(c);vm.runInContext(read("scripts/reading-engine.js"),c);vm.runInContext(extract("function elapsed(){","function toast(")+extract("async function toggleSessionPause(){","async function detectSpotifyDevice("),c);
 now+=15000;assert.equal(c.elapsed(),15000);await c.toggleSessionPause();now+=90000;assert.equal(c.elapsed(),15000);
 await c.toggleSessionPause();now+=5000;assert.equal(c.elapsed(),20000);await c.toggleSessionPause();assert.equal(state.active.elapsedMs,20000);
});
function backup(initial={},fail=false){
 const w={};vm.runInNewContext(read("scripts/book-registry.js")+read("scripts/book-state.js"),{window:w});const HS=w.HSBooks,state=HS.migrate(initial);
 const els={},el=k=>els[k]||(els[k]={textContent:"",disabled:true,files:[]});let blob;
 const doc={querySelector:()=>({append(){}}),createElement:t=>t==="a"?{click(){}}:{querySelector:el}};
 vm.runInNewContext(read("scripts/book-backup.js"),{document:doc,state,HSBooks:HS,window:{confirm:()=>true},save(){if(fail)throw Error("synthetic storage failure");HS.persistActive(state)},render(){},Blob,URL:{createObjectURL(b){blob=b;return "blob:fake"},revokeObjectURL(){}},setTimeout(){}});
 return {HS,state,el,export:async()=>{el("#hsExportLogs").onclick();return blob.text()},import:async raw=>{el("#hsImportLogs").files=[{size:raw.length,text:async()=>raw}];await el("#hsImportLogs").onchange();el("#hsImportApply").onclick()}};
}
test("export/import roundtrip restores logs across books without overwriting existing entries",async()=>{
 const a=backup();a.state.done[1]={minutes:12,notes:"fake original"};a.state.books[a.HS.V].done[2]={minutes:25,notes:"fake second"};
 const raw=await a.export();const b=backup();b.state.done[1]={minutes:99,notes:"keep"};await b.import(raw);
 assert.equal(b.state.done[1].notes,"keep");assert.equal(b.state.books[b.HS.V].done[2].minutes,25);
 const c=backup();await c.import(raw);assert.equal(c.state.done[1].minutes,12);assert.equal(c.state.books[c.HS.V].done[2].notes,"fake second");
});
test("backup should exclude synthetic nested credential fields",async()=>{
 const b=backup();b.state.books[b.HS.IV].extra={accessToken:"SYNTHETIC_SECRET_MARKER"};const raw=await b.export();assert.equal(raw.includes("SYNTHETIC_SECRET_MARKER"),false);
});
test("failed backup save should leave in-memory history unchanged",async()=>{
 const b=backup({},true);await b.import(JSON.stringify({schemaVersion:4,books:{[b.HS.IV]:{done:{2:{minutes:10}}}}}));
 assert.match(b.el("#hsImportPreview").textContent,/Falha/);assert.equal(b.state.done[2],undefined);
});
test("cloud pull rejection preserves local reading history",async()=>{
 const state={activeBookSlug:"fake-book",done:{1:{minutes:12,notes:"keep"}},cloud:{enabled:true,token:"fake-token"},books:{}};
 const c={state,cloudPullSequence:0,stateScope:()=>({}),scopeCurrent:()=>true,tryReading(fn){fn(state);return true},HSBooks:{IV:"fake-book"},cloudConfigured:()=>true,sha256Hex:async()=>"fake-hash",cloudRequest:async()=>{throw Error("synthetic offline")},save(){},render(){},renderCloud(){},toast(){}};
 vm.createContext(c);vm.runInContext(extract("async function cloudPullLogs(","async function cloudConnect("),c);
 assert.equal(await c.cloudPullLogs(false),false);assert.equal(state.done[1].notes,"keep");assert.equal(state.cloud.lastError,"synthetic offline");
});
