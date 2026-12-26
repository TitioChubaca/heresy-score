"use strict";
// Exercise the actual PKCE callback and command path without sockets or credentials.
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
const source=["../../scripts/spotify-read-adapter.js","../../scripts/integration-contracts.js","player.js"].map(read).join("\n");
async function setup({query="?state=test&code=fake",revision=0,accepted=true}={}){
 const score={id:"x".repeat(22),total:12000,mainRuntimeMs:9000,durations:[9000,3000]};
 const music={context:{uri:"spotify:playlist:"+score.id},device:{id:"phone",is_active:true},is_playing:true,item:{uri:"spotify:track:"+"b".repeat(22)},progress_ms:100};
 const responses={status:204,tracks:[9000,3000],writes:[],messages:[],scope:"a"};
 async function intercept(url,opt){
  const u=new URL(url);
  if(u.pathname==="/api/token")return Response.json({access_token:"fixture",expires_in:3600});
  if(opt.method==="GET"&&u.pathname==="/v1/me/player")return Response.json(music);
  if(opt.method==="GET"&&u.pathname.endsWith("/items")){
   if(responses.swap)responses.scope="b";
   return Response.json({items:responses.tracks.map((duration_ms,i)=>({item:{duration_ms,uri:"spotify:track:"+(i?"b":"a").repeat(22)}}))});
  }
  responses.writes.push([u.pathname,JSON.parse(opt.body||"null")]);
  return new Response(null,{status:responses.status,headers:{"Retry-After":"60"}});
 }
 const ctx={window:{},reader:{available:()=>true,revision:()=>revision,bookmark:()=>null,linked:()=>null},
  flow:{book:"legion",unit:"p1-ch03"},scoreFor:()=>score,formatTime:String,
  location:{origin:"http://127.0.0.1",search:query},history:{replaceState(){}},
  sessionStorage:{getItem:()=>JSON.stringify({state:"test",revision:0,time:Date.now(),verifier:"fixture",clientId:"fake"}),removeItem(){}},
  navigator:{onLine:true},AbortController,URLSearchParams,setTimeout,clearTimeout,fetch:intercept};
 vm.runInNewContext(source,ctx);
 const player=ctx.createPlayer(()=>responses.scope,text=>responses.messages.push(text));
 await player.callback();assert.equal(player.connected(),accepted);
 return {player,music,score,ctx,run:action=>player.run(action,score.id,"tail"),responses};
}
test("optional tail requires matching duration sequence and current scope",async()=>{
 const {run,responses:r}=await setup();
 r.tracks=[3000,9000];await run("restore");assert.equal(r.writes.length,0);
 r.tracks=[9000,3000];await run("restore");assert.equal(r.writes[0][1].offset.position,1);
 r.swap=true;await run("restore");assert.equal(r.writes.length,1);
});
test("rate limit prevents a second command and 204 with unchanged item never confirms next",async()=>{
 const {run,responses:r}=await setup();
 await run("next");assert.match(r.messages.at(-1),/Sem confirmação/);
 r.status=429;await run("previous");await run("previous");
 assert.equal(r.writes.length,2);assert.match(r.messages.at(-1),/Limite/);
});
test("PKCE rejects duplicate callback parameters and stale local revisions",async()=>{
 for(const extra of ["&state=test","&code=fake","&error=access_denied"])
  await setup({query:"?state=test&code=fake"+extra,accepted:false});
 await setup({revision:1,accepted:false});
});
test("return rejects restricted, inactive, private, stale or unpositioned playback",async()=>{
 const {player,music,score,ctx,responses}=await setup();
 const read=()=>player.observe(score.id);
 assert.equal((await read()).point,undefined);
 music.item.duration_ms=3000;music.is_playing=false;
 assert.equal((await read()).point.positionMs,100);
 for(const flags of [{is_active:false},{is_private_session:true},{is_restricted:true}]){
  const original=music.device;
  music.device={...original,...flags};
  assert.equal((await read()).point,undefined);
  music.device=original;
 }
 const pending=read();ctx.reader.revision=()=>1;
 assert.equal(await pending,undefined);
 const switched=read();player.choose(null);
 assert.equal(await switched,undefined);
 assert.equal(responses.writes.length,0);
});
test("Spotify action restrictions suppress commands before transmission",async()=>{
 const {run,music,responses}=await setup();
 music.actions={disallows:{pausing:true,resuming:true,skipping_next:true,skipping_prev:true}};
 for(const command of ["pause","next","previous","resume"]){
  music.is_playing=command!=="resume";
  await run(command);assert.match(responses.messages.at(-1),/indisponível/);
 }
 assert.equal(responses.writes.length,0);
});
