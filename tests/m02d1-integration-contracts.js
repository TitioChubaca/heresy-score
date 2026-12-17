"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function setup(){
 const w={};vm.runInNewContext(["book-registry","book-state","local-persistence","reading-engine","integration-contracts"].map(x=>read("scripts/"+x+".js")).join("\n"),{window:w,AbortController,setTimeout,clearTimeout});
 const {HSBooks:B,HSBookRegistry:R,HSPersistence:P,HSReadingEngine:E,HSIntegrationContracts:I}=w;
 const state=B.migrate({activeBookSlug:B.VI,spotify:{playlists:{[B.VI+":1"]:{id:"fake-playlist"}},chapterRuntime:{}},cloud:{token:"fake"}});
 let disk,now=1000;const storage={setItem(k,v){disk=v},getItem(){return disk}},commit=fn=>P.transact(storage,"fake",state,B,fn);
 P.save(storage,"fake",state,B);
 const calls=[];function adapter(service,transport,timeoutMs=100){
  const factory=service==="spotify"?I.createSpotify:I.createSupabase;
  return factory({transport:request=>{calls.push(request);return transport(request)},capture:()=>["book","session",service==="spotify"?"spotify":"cloud"].map(k=>P.capture(state,k)),current:tokens=>tokens.every(t=>P.current(state,t)),timeoutMs,clock:()=>now});
 }
 return {B,R,P,E,I,state,commit,calls,adapter,advance:ms=>now+=ms,disk:()=>disk};
}
const tick=()=>new Promise(r=>setImmediate(r));
test("both adapters distinguish 401 and 403 without exposing response secrets or retrying",async()=>{
 for(const svc of ["spotify","supabase"])for(const status of [401,403]){
  const s=setup(),a=s.adapter(svc,async()=>({status,data:{secret:"SYNTH_SECRET"}}));
  const result=await a.execute(svc==="spotify"?"playback":"pullLogs",{},"x");
  assert.equal(result.code,status===401?"unauthorized":"forbidden");assert.equal(result.status,status);assert.equal(s.calls.length,1);assert(!JSON.stringify(result).includes("SYNTH_SECRET"));
 }
});
test("429 honors retry-after and permits explicit retry only after cooldown",async()=>{const s=setup();let count=0;const a=s.adapter("spotify",async()=>++count===1?{status:429,retryAfter:"2"}:{status:204});assert.equal((await a.execute("playback",{},"x")).retryAfterMs,2000);assert.equal((await a.execute("playback",{},"y")).code,"rate-limited");assert.equal(s.calls.length,1);s.advance(2000);assert.equal((await a.execute("playback",{},"x")).ok,true);assert.equal(s.calls.length,2)});
test("unavailable or rejected transport does not replay writes",async()=>{const s=setup();for(const transport of [async()=>({status:503}),async()=>{throw Error("secret") }]){const a=s.adapter("supabase",transport),r=await a.execute("pushLog",{},"x");assert.equal(r.code,"unavailable");assert.equal(r.outcomeUnknown,true)}assert.equal(s.calls.length,2)});
test("timeout aborts signal, discards late response and reports uncertain write",async()=>{const s=setup();let resolve;const a=s.adapter("spotify",()=>new Promise(r=>resolve=r),10);const before=s.disk(),r=await a.execute("play",{},"x");assert.equal(r.code,"timeout");assert.equal(r.outcomeUnknown,true);assert.equal(s.calls[0].signal.aborted,true);resolve({status:204});await tick();assert.equal(s.disk(),before)});
test("round trip book switch and session replacement invalidate delayed responses",async()=>{const s=setup();let resolve;const a=s.adapter("spotify",()=>new Promise(r=>resolve=r));let job=a.execute("playlist",{},"x");await tick();s.commit(d=>s.B.switchBook(d,s.B.V));s.commit(d=>s.B.switchBook(d,s.B.VI));resolve({status:200,data:{id:"old"}});assert.equal((await job).code,"stale");job=a.execute("playback",{},"y");await tick();s.commit(d=>s.E.start(d,s.R,1,false,1000));resolve({status:200,data:{id:"old"}});assert.equal((await job).code,"stale")});
test("disconnect invalidates pending request and explicit reconnect enables fresh operation",async()=>{const s=setup();let resolve;const a=s.adapter("supabase",()=>new Promise(r=>resolve=r));const old=a.execute("pullLogs",{},"x");await tick();const oldResolve=resolve;a.disconnect();assert.equal((await a.execute("pullLogs",{},"y")).code,"disconnected");a.reconnect();const fresh=a.execute("pullLogs",{},"x");await tick();oldResolve({status:200,data:["old"]});assert.equal((await old).code,"stale");resolve({status:200,data:["new"]});assert.equal((await fresh).data[0],"new")});
test("same operation key in flight prevents duplicate write, separate keys are independent",async()=>{const s=setup();let resolve;const a=s.adapter("spotify",()=>new Promise(r=>resolve=r));const job=a.execute("createPlaylist",{},"same");await tick();assert.equal((await a.execute("createPlaylist",{},"same")).code,"duplicate");assert.equal(s.calls.length,1);resolve({status:201,data:{id:"fake"}});assert.equal((await job).data.id,"fake");assert.equal((await a.execute("bogus",{},"x")).code,"invalid-operation")});
test("local engine and history progress independently while both services are offline",async()=>{const s=setup();const a=s.adapter("spotify",async()=>({status:503})),b=s.adapter("supabase",async()=>({status:503}));s.commit(d=>{s.E.start(d,s.R,1,false,1000);d.active.sceneMarkers=[{kind:"fake"}];d.active.lastSpotifyProgress={playlistId:"fake-playlist",positionMs:30}});await a.execute("play",{},"x");s.commit(d=>s.E.pause(d,13000));await b.execute("pushLog",{},"x");s.commit(d=>s.E.finish(d,15000));assert.equal(s.state.done[1].musicTelemetry.readDurationMs,12000);assert.equal(s.state.done[1].sceneMarkers.length,1);assert.equal(s.state.done[1].musicTelemetry.lastSpotifyProgress.playlistId,"fake-playlist");assert.equal(s.state.spotify.playlists[s.B.VI+":1"].id,"fake-playlist");assert.equal(s.state.done[1].cloudSynced,false);assert.equal(s.state.active,null)});
