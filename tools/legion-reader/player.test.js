"use strict";
// Exercise the actual PKCE callback and command path without sockets or credentials.
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
const source=["../../scripts/spotify-read-adapter.js","../../scripts/integration-contracts.js","player.js"].map(read).join("\n");
async function setup(){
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
 const ctx={window:{},reader:{available:()=>true,bookmark:()=>null,linked:()=>null},
  flow:{book:"legion",unit:"p1-ch03"},scoreFor:()=>score,formatTime:String,
  location:{origin:"http://127.0.0.1",search:"?state=test&code=fake"},history:{replaceState(){}},
  sessionStorage:{getItem:()=>JSON.stringify({state:"test",time:Date.now(),verifier:"fixture",clientId:"fake"}),removeItem(){}},
  navigator:{onLine:true},AbortController,URLSearchParams,setTimeout,clearTimeout,fetch:intercept};
 vm.runInNewContext(source,ctx);
 const player=ctx.createPlayer(()=>responses.scope,text=>responses.messages.push(text));
 await player.callback();assert(player.connected());
 return {run:action=>player.run(action,score.id,"tail"),responses};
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
