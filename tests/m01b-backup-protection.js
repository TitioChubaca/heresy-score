"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
function setup(){
 const w={};vm.runInNewContext(read("scripts/book-registry.js")+read("scripts/book-state.js"),{window:w});const HS=w.HSBooks,state=HS.migrate({spotify:{playlists:{fake:{id:"fake-id"}}},cloud:{token:"SYNTH_GLOBAL"}});
 const elements={},el=k=>elements[k]||(elements[k]={disabled:true,files:[],textContent:""});
 const document={querySelector:()=>({append(){}}),createElement:t=>t==="a"?{click(){}}:{querySelector:el}};
 let blob,stored,fail=false,renderFail=false,writes=0;
 const html=read("index.html"),saveSource=html.slice(html.indexOf("function save(){"),html.indexOf("function status(c)"));
 assert.match(saveSource,/HSPersistence\.save/);
 const ctx={HSBooks:HS,state,document,window:{confirm:()=>true},KEY:"fake",localStorage:{setItem(k,v){if(fail)throw Error("quota");stored=v;writes++}},render(){if(renderFail)throw Error("render")},Blob,URL:{createObjectURL(b){blob=b;return "blob:fake"},revokeObjectURL(){}},setTimeout(){}};
 vm.createContext(ctx);vm.runInContext(read("scripts/local-persistence.js"),ctx);ctx.HSPersistence=ctx.window.HSPersistence;vm.runInContext(saveSource+read("scripts/book-backup.js"),ctx);ctx.save();
 return {HS,state,el,save:ctx.save,stored:()=>stored,writes:()=>writes,fail:v=>fail=v,renderFail:v=>renderFail=v,export:async()=>{el("#hsExportLogs").onclick();return blob.text()},preview:async obj=>{const raw=JSON.stringify(obj);el("#hsImportLogs").files=[{size:raw.length,text:async()=>raw}];await el("#hsImportLogs").onchange()},apply:()=>el("#hsImportApply").onclick()};
}
test("allowlist retains reading fields and excludes secrets at every nested level without mutating state",async()=>{
 const b=setup(),s=b.state,book=s.books[b.HS.IV];
 const mark={uri:"spotify:track:fake",title:"fake title",artist:"fake artist",verdict:"fit",elapsedMs:5,markedAt:"fake date",Authorization:"SYNTH_AUTH",other:{password:"SYNTH_PASS"}};
 s.done[1]={minutes:12,notes:"token is a word in my notes",feedbackIssues:["fake issue",{apiKey:"SYNTH_API"}],trackFeedback:[mark],musicTelemetry:{readDurationMs:123,lastSpotifyProgress:{uri:mark.uri,positionMs:11,playlistId:"fake-id",refresh_token:"SYNTH_REFRESH"},secret:"SYNTH_TELEMETRY"},extra:"SYNTH_UNKNOWN"};
 s.active={chapter:2,paused:true,elapsedMs:15,currentTrack:mark,trackFeedback:[mark],credentials:{key:"SYNTH_ACTIVE"}};
 book.pendingReopens={3:{record:{minutes:7,notes:"reopen",password:"SYNTH_REOPEN"},reopenedAt:"fake date"}};
 book.recentFinishSnapshot={chapter:3,book:b.HS.IV,active:s.active,elapsedMs:15,closedAt:1,token:"SYNTH_SNAPSHOT"};
 book.rating={value:3,max:5,unit:"fake",source:"fake",privateKey:"SYNTH_RATING"};
 const before=JSON.stringify(s),raw=await b.export(),r=JSON.parse(raw).books[b.HS.IV];
 assert(!raw.includes("SYNTH_"));assert.equal(JSON.stringify(s),before);
 assert.equal(r.done[1].notes,s.done[1].notes);assert.equal(r.done[1].trackFeedback[0].verdict,"fit");assert.equal(r.done[1].musicTelemetry.lastSpotifyProgress.playlistId,"fake-id");
 assert.deepEqual(r.done[1].feedbackIssues,["fake issue"]);assert.equal(r.active.elapsedMs,15);assert.equal(r.pendingReopens[3].record.notes,"reopen");assert.equal(r.recentFinishSnapshot.active.currentTrack.title,"fake title");assert.equal(r.rating.value,3);
});
test("atomic storage failure preserves exact state and disk across books; retry commits once",async()=>{
 const b=setup(),s=b.state;s.done[1]={minutes:8,notes:"keep"};s.active={chapter:3,paused:true,elapsedMs:50};b.save();
 const before=JSON.stringify(s),stored=b.stored(),writes=b.writes(),books=s.books,done=s.done;
 const payload={schemaVersion:3,books:{[b.HS.IV]:{done:{1:{minutes:99},2:{minutes:10,password:"SYNTH_IMPORT"}}},[b.HS.V]:{done:{2:{minutes:20,trackFeedback:[{uri:"spotify:track:fake",accessToken:"SYNTH_IMPORT"}]}}}}};
 await b.preview(payload);assert.equal(JSON.stringify(s),before);b.fail(true);b.apply();
 assert.match(b.el("#hsImportPreview").textContent,/Falha/);assert.equal(JSON.stringify(s),before);assert.equal(s.books,books);assert.equal(s.done,done);assert.equal(b.stored(),stored);assert.equal(b.writes(),writes);
 b.fail(false);b.apply();assert.equal(b.writes(),writes+1);assert.equal(s.done[1].notes,"keep");assert.equal(s.done[2].minutes,10);assert.equal(s.books[b.HS.V].done[2].minutes,20);assert.equal(s.active.elapsedMs,50);assert(!b.stored().includes("SYNTH_IMPORT"));assert.equal(b.el("#hsImportApply").disabled,true);
});
test("reopened logs remain open even if reopened after preview; render failure is not a failed save",async()=>{
 const b=setup(),s=b.state;await b.preview({schemaVersion:4,books:{[b.HS.IV]:{done:{2:{minutes:10},3:{minutes:12}}}}});
 s.books[b.HS.IV].pendingReopens={2:{record:{minutes:7}}};b.renderFail(true);b.apply();
 assert.equal(s.done[2],undefined);assert.equal(s.done[3].minutes,12);assert.equal(JSON.parse(b.stored()).done[3].minutes,12);assert.match(b.el("#hsImportPreview").textContent,/Dados salvos/);assert.equal(b.el("#hsImportApply").disabled,true);
});

test("ARQ01B1 marker and legacy reading type export/restore stay credential-free",async()=>{
 const b=setup(),s=b.state,slug=b.HS.IV;
 const mark={kind:"need-action",elapsedMs:123,at:"2026-01-01T00:00:00.000Z",track:{uri:"fake",title:"synthetic",artist:"synthetic",secret:"SYNTH_MARK_SECRET"},token:"SYNTH_MARK"};
 s.done[1]={minutes:5,notes:"synthetic",readingType:"epilogue",sceneMarkers:[mark]};
 s.active={chapter:2,paused:true,elapsedMs:123,sceneMarkers:[mark]};
 s.books[slug].pendingReopens={3:{record:{minutes:5,sceneMarkers:[mark]}}};
 s.books[slug].recentFinishSnapshot={chapter:3,book:slug,active:s.active,elapsedMs:123,closedAt:1};
 const raw=await b.export(),backup=JSON.parse(raw),book=backup.books[slug];
 assert(!raw.includes("SYNTH_MARK"));assert.equal(book.done[1].sceneMarkers[0].track.title,"synthetic");
 assert.equal(book.done[1].readingType,"epilogue");assert.equal(book.active.sceneMarkers[0].elapsedMs,123);
 assert.equal(book.pendingReopens[3].record.sceneMarkers[0].kind,"need-action");
 assert.equal(book.recentFinishSnapshot.active.sceneMarkers[0].elapsedMs,123);
 const target=setup();await target.preview(backup);target.apply();
 assert.equal(target.state.done[1].sceneMarkers[0].elapsedMs,123);assert.equal(target.state.done[1].readingType,"epilogue");
 assert(!target.stored().includes("SYNTH_MARK"));
});
