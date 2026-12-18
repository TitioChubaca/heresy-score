"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),crypto=require("node:crypto"),{execFileSync}=require("node:child_process"),path=require("node:path");
const {inspect,ownerHash}=require("./legacy-audit"),{world,preview,memory}=require("../arq01c4/dry-run");
const root=path.resolve(__dirname,"../.."),sha="39957fed7b6e1c581ec99cd89dc1fc5c4f74220a";
const read=n=>execFileSync("git",["show",sha+":"+n],{cwd:root,encoding:"utf8",maxBuffer:12*1024*1024});
const html=read("index.html"),copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>assert.deepEqual(copy(a),copy(b));
const chunk=(start,end)=>{const a=html.indexOf(start),b=html.indexOf(end,a+1);assert(a>=0&&b>a);return html.slice(a,b)};
const at="2026-01-01T00:00:00.000Z",ms=Date.parse(at),slug="fulgrim",code=crypto.randomUUID(),proof={ownerHash:ownerHash(code),readerId:crypto.randomUUID(),verified:true};
async function fixture(version=4){
 const {R}=world(),books={};
 for(const b of R.list())books[b.slug]={slug:b.slug,title:b.title,chapterCount:b.unitCount,status:"reading",done:{},active:null,rating:{value:4,max:5,unit:"fixture",source:"synthetic"}};
 // Synthetic data only, never execute legacy personal defaults/initialization.
 const state={schemaVersion:version,activeBookSlug:slug,books,done:{},active:{chapter:1,startedAt:ms,resumedAt:ms,elapsedMs:120000,paused:true,pausedAt:ms+120000,currentTrack:{uri:"spotify:track:FixtureOne",title:"Fictional track",artist:"Fictional artist"},trackFeedback:[{uri:"spotify:track:FixtureOne",title:"Fictional track",artist:"Fictional artist",verdict:"fit",elapsedMs:2000,markedAt:at}],sceneMarkers:[{kind:"need-action",elapsedMs:5000,track:null,at}],lastSpotifyProgress:{uri:"spotify:track:FixtureOne",positionMs:4000,capturedAt:ms,playlistId:"FixturePlaylistOne"},musicOffsetMs:0,resumeFromSavedPoint:true,musicRestoredAt:at,musicRestoredTrack:0,musicRestoredPositionMs:4000},view:"reading",archiveFilter:"all",showAllChapters:false,playlistUrl:"https://example.invalid/legacy",cloud:{token:code,url:"https://example.invalid",anonKey:"fixture-key",enabled:false,lastSync:null,lastError:"",userDisabled:true},spotify:{clientId:"fixture",accessToken:"SECRET_FIXTURE",refreshToken:"SECRET_FIXTURE",expiresAt:0,deviceId:"FixtureDevice",deviceName:"Fixture device",deviceActive:false,lastDeviceError:"",playlistId:"FixturePlaylistOne",playlistUrl:"https://example.invalid/playlist",trackCache:{"fixture":"spotify:track:FixtureOne"},playlists:{},chapterRuntime:{1:{durationMs:180000,targetMs:180000,trackCount:1,finalCueIndex:0,auditTracks:[{position:1,title:"Fictional track",seconds:180}],verified:true,status:"WITHIN_RANGE",auditTargetMs:180000,auditOrderMatches:true,verifiedAt:at,sourceSignature:"fixture",autoFitResult:"fixture"}},auditResults:{1:{status:"VERIFIED",at,message:"fixture"}},scoreDurations:{1:180000}}};
 for(const b of R.list())for(const u of b.units)state.spotify.playlists[R.playlistKey(b.slug,u.index)]={id:"FixturePlaylist"+b.order+"X"+u.index,url:"https://example.invalid/playlist",durationMs:180000,trackCount:1,finalCueIndex:0,scoreSignature:"fixture",preflightComplete:true,verifiedAt:at,verifiedSequence:["spotify:track:FixtureOne"],sourceVerifiedBy:"fixture",lastCorrection:"existing-playlist-verified",editorialStatus:"fixture",connectedFromUserFolder:true,editorialFit:{removedIndexes:[],addedCues:[]}};
 const dom={fbNotes:{value:"Fictional note"},feedbackDialog:{close(){}}};
 const segs=[["length","short"],["intensity","high"],["opening","fit"],["peak","fit"],["ending","fit"],["ambience","fit"],["transitions","fit"]].map(([key,value])=>({dataset:{key},querySelector:()=>({dataset:{value}})}));
 const context=vm.createContext({state,window:{},Date,elapsed:()=>120000,save:()=>context.window.HSBooks.persistActive(state),render(){},openLog(){},target:null,$:id=>dom[id]??(dom[id]={}),document:{querySelectorAll:()=>segs},toast(){},cloudPushChapter:()=>{throw Error("network forbidden")}});
 vm.runInContext(read("scripts/book-state.js"),context);context.HSBooks=context.window.HSBooks;
 // Exact legacy finish implementation; emulate the two wrappers' captured session and marker save.
 const savedSession=copy(state.active);
 state.books[slug].recentFinishSnapshot={chapter:1,book:slug,active:savedSession,elapsedMs:120000,closedAt:ms+120000};
 vm.runInContext(chunk("function finish(){","function openLog(c)"),context);context.finish();
 state.done[1].sceneMarkers=copy(savedSession.sceneMarkers);
 const feedback=chunk('$("saveFeedback").onclick=async()=>{','\ndocument.querySelectorAll("[data-archive-filter]")');
 vm.runInContext(feedback,context);await dom.saveFeedback.onclick();
 state.active={...savedSession,chapter:2};context.window.HSBooks.persistActive(state);
 // Populate the other 65 units with fictional copies, including real index mapping (VI Prelude/Aftermath).
 for(const b of R.list())for(const u of b.units)if(b.slug!==slug||u.index>2)state.books[b.slug].done[u.index]={...copy(state.done[1]),notes:"Fictional record"};
 // The root patch-v0102.js also writes an epilogue record with scorePlannedMinutes.
 state.books["flight-of-the-eisenstein"].done[17]={minutes:null,scorePlannedMinutes:7.5,length:"not_measured",readingType:"epilogue",notes:"Fictional unmeasured reading",finishedAt:at,cloudSynced:false};
 state.done=copy(state.books[slug].done);state.schemaVersion=version;
 return {state,context,savedSession,R};
}
function exportActual(state){
 // Execute the real legacy export callback in an isolated DOM stub; no browser storage/network.
 const {R}=world();let captured;
 const els=new Map(),node=()=>({append(){},click(){},querySelector(k){if(!els.has(k))els.set(k,node());return els.get(k)}});
 const c=vm.createContext({state,window:{},document:{querySelector:()=>node(),createElement:()=>node()},Blob:class{constructor(parts){captured=parts.join("")}},URL:{createObjectURL:()=> "blob:fixture",revokeObjectURL(){}},setTimeout(){},Date});
 vm.runInContext(read("scripts/book-state.js"),c);c.HSBooks=c.window.HSBooks;
 vm.runInContext(read("scripts/book-backup.js"),c);els.get("#hsExportLogs").onclick();assert(captured);return captured;
}
test("actual v0.19.1 finish and saveFeedback generate formerly unsupported feedback and playback fields, now preserved in C4 projection",async()=>{
 const {state}=await fixture(),raw=JSON.stringify(state),p=inspect(raw,{proof,destinationEmpty:true});
 assert.equal(p.format,"local-state");assert.equal(p.activationAllowed,false);assert.equal(p.registryUnits,67);assert.equal(p.playlistKeys,67);
 assert.equal(p.records.length,66);assert(!p.blockers.includes("reading-projection-rejected"),JSON.stringify(p.blockers));
 assert(!p.blockers.includes("reading-projection-loss"),JSON.stringify(p.readingDiffs.filter(x=>x.kind!=="preserved")));
 assert.equal(state.done[1].ending,"fit");assert.equal(state.done[1].ambience,"fit");assert.equal(state.done[1].transitions,"fit");assert(p.readingDiffs.some(x=>x.field.endsWith("/17/scorePlannedMinutes")&&x.kind==="preserved"));
 for(const k of ["musicRestoredAt","musicRestoredTrack","musicRestoredPositionMs"])assert(p.readingDiffs.some(x=>x.field.endsWith("/active/"+k)&&x.kind==="preserved"));
 assert(p.blockers.includes("remote-reconciliation-required"));assert(p.blockers.includes("playlist-equivalence-unverified"));
 assert(!JSON.stringify(p).includes("SECRET_FIXTURE"));assert.equal(JSON.stringify(state),raw);
 console.log("D1 LEGACY LOCAL",JSON.stringify({schema:4,records:p.records.length,playlistKeys:p.playlistKeys,fields:p.readingDiffs.reduce((a,x)=>(a[x.kind]=(a[x.kind]||0)+1,a),{}),blockers:p.blockers}));
});
test("actual legacy reading-backup-v2 export is unbound and lacks full music/runtime state; core retained, no migration",async()=>{
 const {state}=await fixture();const raw=exportActual(copy(state)),b=JSON.parse(raw);
 assert.equal(b.exportVersion,"reading-backup-v2");assert(!Object.hasOwn(b,"owner"));assert(!Object.hasOwn(b,"activeBookSlug"));assert(!Object.hasOwn(b,"spotify"));assert(!Object.hasOwn(b.books[slug],"spotifyAuditSnapshot"));
 const p=inspect(raw,{proof,destinationEmpty:true});assert.equal(p.activationAllowed,false);assert(p.blockers.includes("backup-unbound-provenance-required"));assert(p.blockers.includes("backup-missing-selection-and-music"));assert(!p.blockers.includes("reading-projection-loss"));assert(!p.blockers.includes("reading-projection-rejected"));
 console.log("D1 LEGACY BACKUP",JSON.stringify({format:p.format,records:p.records.length,fields:p.readingDiffs.reduce((a,x)=>(a[x.kind]=(a[x.kind]||0)+1,a),{}),blockers:p.blockers}));
});
test("v3 rich alias, v3 incomplete, wrong owner, unknown nested/empty and suspended legacy record all block activation",async()=>{
 const {state}=await fixture(3),raw=JSON.stringify(state);
 const good=inspect(raw,{proof,destinationEmpty:true});assert(!good.blockers.includes("reading-projection-loss"));assert.equal(good.schemaVersion,3);
 assert(inspect(raw,{proof:{...proof,ownerHash:ownerHash("wrong")},destinationEmpty:true}).blockers.includes("owner-proof-mismatch"));
 assert(inspect(raw,{proof,destinationEmpty:false}).blockers.includes("destination-occupied-or-unverified"));
 const unknown=copy(state);unknown.books[slug].done[1].unexpectedEmpty={};unknown.done=copy(unknown.books[slug].done);
 assert(inspect(JSON.stringify(unknown),{proof,destinationEmpty:true}).blockers.includes("reading-projection-loss"));
 const nested=copy(state);nested.books[slug].active.musicRestoredPositionMs=-1;nested.active=copy(nested.books[slug].active);
 assert(inspect(JSON.stringify(nested),{proof,destinationEmpty:true}).blockers.includes("reading-projection-rejected"));
 const diverge=copy(state);diverge.done[1].notes="different";assert(inspect(JSON.stringify(diverge),{proof,destinationEmpty:true}).blockers.includes("divergent-alias"));
 const bad=copy(state);bad.spotify.playlists["descent-of-angels:26"]={id:"fixture"};assert(inspect(JSON.stringify(bad),{proof,destinationEmpty:true}).blockers.includes("playlist-key-invalid"));
 const unknownMusic=copy(state);unknownMusic.spotify.playlists["fulgrim:1"].unknownEmpty={};
 assert(inspect(JSON.stringify(unknownMusic),{proof,destinationEmpty:true}).blockers.includes("unknown-fields"));

 const v3={schemaVersion:3,activeBookSlug:"flight-of-the-eisenstein",done:{1:{minutes:1}},active:null};assert(inspect(JSON.stringify(v3),{proof,destinationEmpty:true}).blockers.includes("books-missing"));
 const reopen=copy(state);reopen.books[slug].pendingReopens={1:{record:reopen.done[1],reopenedAt:at}};delete reopen.books[slug].done[1];delete reopen.done[1];
 const r=inspect(JSON.stringify(reopen),{proof,destinationEmpty:true});assert(r.blockers.includes("legacy-reopen-review-required"));assert.equal(r.activationAllowed,false);
 assert.equal(inspect('{"schemaVersion":4,"__proto__":{}}').blockers[0],"unsafe-key");
});
test("existing C4 direct migration rejects full local and real backup envelope instead of fabricating journals",async()=>{
 const {state}=await fixture(),{w}=world(),binding={owner:"synthetic-b",readerId:crypto.randomUUID()};
 for(const raw of [JSON.stringify(state),exportActual(copy(state))]){
  const input=[raw,JSON.stringify(w.HSArqRuntime.emptyJournal()),JSON.stringify(w.HSArqRuntime.emptyMusic())],before=input.slice();
  const p=preview({binding,raw:input});assert.equal(p.ok,false);same(input,before);
 }
});
test("legacy cloud push may commit before response failure; legacy pull merges local data and marks synced without receipt",async()=>{
 const {state,context}=await fixture();state.active=null;state.cloud.enabled=true;state.done={1:{minutes:10,notes:"local divergent"}};
 const remote=new Map();Object.assign(context,{cloudConfigured:()=>true,sha256Hex:async x=>ownerHash(x),renderCloud(){},cloudRequest:async(route,opt)=>{
  if(opt?.method==="POST"){const r=JSON.parse(opt.body);remote.set(r.chapter,r);throw Error("simulated lost response after commit")}
  return [{...remote.get(1),chapter:1,book_slug:slug,payload:{minutes:99,notes:"remote divergent"},minutes:99,notes:"remote divergent",updated_at:at}];
 }});
 vm.runInContext(chunk("async function cloudPushChapter(","async function cloudSyncAll(")+chunk("async function cloudPullLogs(","async function cloudConnect("),context);
 assert.equal(await context.cloudPushChapter(1),false);assert.equal(state.done[1].cloudSynced,false);assert.equal(remote.size,1);
 assert.equal(await context.cloudPullLogs(false),true);assert.equal(state.done[1].cloudSynced,true);assert.equal(state.done[1].notes,"local divergent");assert.equal(state.done[1].minutes,10);
 assert(!Object.hasOwn(state.done[1],"operationId"));assert(!Object.hasOwn(state.done[1],"revision"));
 console.log("D1 LEGACY CLOUD: committed but false flag; divergent pull true flag; no CAS receipts");
});
test("C4 record/backup/engine preserve real feedback fields through reopen finish and reject invalid types",async()=>{
 const {state}=await fixture(),{w,R,B,contract}=world(),record=state.done[1];
 const projected=w.HSSyncRecovery.record(record);assert.equal(projected.ending,"fit");assert.equal(projected.ambience,"fit");assert.equal(projected.transitions,"fit");assert.throws(()=>w.HSSyncRecovery.record({...record,ending:{bad:true}}));
 const d=B.migrate({activeBookSlug:slug});d.done[1]=copy(record);B.persistActive(d);w.HSReadingEngine.reopen(d,1,ms+240000);w.HSReadingEngine.finish(d,ms+300000);
 for(const k of ["ending","ambience","transitions","notes"])assert.equal(d.done[1][k],record[k]);
});
