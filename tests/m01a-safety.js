"use strict";
// Offline regression tests: fake records only; no credentials or network.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
function setup(){
 const ctx={window:{}};vm.runInNewContext(read("scripts/book-registry.js")+read("scripts/book-state.js"),ctx);
 const HS=ctx.window.HSBooks;
 const state=HS.migrate({activeBookSlug:HS.V,books:{[HS.V]:{done:{1:{minutes:20,notes:"synthetic"}}}},spotify:{playlists:{[HS.V+":1"]:{id:"fake-a"},[HS.VI+":1"]:{id:"fake-b"}}}});
 return {HS,state};
}
test("persist and reload preserve book-specific progress and playlist associations",()=>{
 const {HS,state}=setup();
 HS.switchBook(state,HS.VI);state.done[1]={minutes:35};HS.persistActive(state);
 const reloaded=HS.migrate(JSON.parse(JSON.stringify(state)));
 assert.equal(reloaded.done[1].minutes,35);
 HS.switchBook(reloaded,HS.V);assert.equal(reloaded.done[1].minutes,20);
 assert.equal(reloaded.spotify.playlists[HS.V+":1"].id,"fake-a");
 assert.equal(reloaded.spotify.playlists[HS.VI+":1"].id,"fake-b");
});
test("paused session survives reload; switching cannot discard it",()=>{
 const {HS,state}=setup();
 state.active={chapter:2,paused:true,elapsedMs:123456};HS.persistActive(state);
 const restored=HS.migrate(JSON.parse(JSON.stringify(state)));
 assert.equal(restored.active.elapsedMs,123456);assert.equal(restored.active.paused,true);
 assert.throws(()=>HS.switchBook(restored,HS.VI));
 assert.equal(restored.activeBookSlug,HS.V);
});
function backup(){
 const {HS,state}=setup();const els={};let saves=0,exported,confirm=false;
 const el=id=>els[id]||(els[id]={textContent:"",disabled:true,files:[],style:{}});
 const section={querySelector:el};
 const document={querySelector:()=>({append(){}}),createElement:tag=>tag==="a"?{click(){}}:section};
 const ctx={document,state,HSBooks:HS,window:{confirm:()=>confirm},save(){saves++},render(){},Blob,URL:{createObjectURL(b){exported=b;return "blob:fake"},revokeObjectURL(){}},setTimeout(){}};
 vm.runInNewContext(read("scripts/book-backup.js"),ctx);
 return {HS,state,el,saves:()=>saves,exported:()=>exported,confirm:()=>{confirm=true}};
}
test("malformed, unsupported and out-of-range backups cannot change logs",async()=>{
 const b=backup(),input=b.el("#hsImportLogs"),apply=b.el("#hsImportApply");
 for(const raw of ["{",JSON.stringify({schemaVersion:99,books:{}}),JSON.stringify({schemaVersion:4,books:{[b.HS.V]:{done:{26:{minutes:1}}}}})]){
  const before=JSON.stringify(b.state.done);
  input.files=[{size:raw.length,text:async()=>raw}];await input.onchange();
  assert.equal(apply.disabled,true);apply.onclick();assert.equal(b.saves(),0);assert.equal(JSON.stringify(b.state.done),before);
 }
});
test("cancelled import does not write; export omits global credentials",async()=>{
 const b=backup(),input=b.el("#hsImportLogs"),apply=b.el("#hsImportApply");
 b.state.spotify.accessToken="FAKE_TOKEN_ONLY";b.state.books[b.HS.V].token="FAKE_BOOK_TOKEN";
 const raw=JSON.stringify({schemaVersion:4,books:{[b.HS.V]:{done:{2:{minutes:10}}}}});
 input.files=[{size:raw.length,text:async()=>raw}];await input.onchange();
 assert.equal(apply.disabled,false);apply.onclick();assert.equal(b.saves(),0);assert.equal(b.state.done[2],undefined);
 b.el("#hsExportLogs").onclick();const exported=await b.exported().text();
 assert(!exported.includes("FAKE_TOKEN_ONLY"));assert(!exported.includes("FAKE_BOOK_TOKEN"));
 assert.equal(JSON.parse(exported).books[b.HS.V].done[1].minutes,20);
});
