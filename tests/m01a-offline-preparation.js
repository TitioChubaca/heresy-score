"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
test("offline preparation fails closed and explicit retry preserves reading and playlist pointer",async()=>{
 const slug="descent-of-angels",state={activeBookSlug:slug,active:null,done:{},spotify:{playlistId:"fake-current",playlistUrl:"fake-url",auditResults:{},chapterRuntime:{}}};
 const els={},el=k=>els[k]||(els[k]={textContent:"",disabled:false});
 const section={style:{},querySelector:el};
 const document={visibilityState:"visible",getElementById:()=>null,createElement:()=>section,addEventListener(){}};
 const window={addEventListener(){},HSScoreReadiness:{spotifyPrepared:n=>state.spotify.chapterRuntime[n]?.verified===true}};
 let connected=false,fail=true,calls=0;
 const ctx={window,document,state,HSBooks:{VI:slug,unitLabel:(_,n)=>"Unit "+n},chapters:[{number:1}],SCORES:{1:[["Fake cue","Fake artist"]]},spotifyConnected:()=>connected,
 spotifySyncChapter:async n=>{calls++;state.spotify.playlistId="fake-future";if(fail)throw Error("synthetic offline");state.spotify.chapterRuntime[n]={verified:true}},
 save(){},render(){},setTimeout:()=>1,clearTimeout(){},fetch(){throw Error("Network forbidden")}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../scripts/bookvi-read-ahead.js"),"utf8"),ctx);
 const prep=window.HSBookVIReadAhead;
 assert.equal(await prep.prepare(true),false);assert.equal(calls,0);
 connected=true;assert.equal(await prep.prepare(true),false);assert.equal(calls,1);
 assert.equal(state.spotify.playlistId,"fake-current");assert.equal(state.active,null);assert.equal(Object.keys(state.done).length,0);
 assert.equal(el("#hsReadAheadRetry").disabled,false);
 fail=false;assert.equal(await prep.prepare(true),true);assert.equal(calls,2);
 assert.equal(state.spotify.playlistId,"fake-current");assert.equal(state.spotify.playlistUrl,"fake-url");assert.equal(state.active,null);assert.equal(Object.keys(state.done).length,0);
});
