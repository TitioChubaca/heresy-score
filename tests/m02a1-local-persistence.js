"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(read("scripts/book-registry.js")+read("scripts/book-state.js")+read("scripts/local-persistence.js"),ctx);
const B=ctx.window.HSBooks,P=ctx.window.HSPersistence,key="heresy-score-v01",copy=x=>JSON.parse(JSON.stringify(x));
const fixture=(version,slug)=>({schemaVersion:version,activeBookSlug:slug,books:{[B.IV]:{done:{1:{minutes:12,notes:"synthetic",unknown:{future:1}}}},[B.V]:{done:{2:{minutes:20}},pendingReopens:{3:{record:{minutes:8}}}},[B.VI]:{done:{25:{minutes:4}},active:{chapter:23,paused:true,elapsedMs:123}}},spotify:{accessToken:"fake-token",playlists:{fake:{id:"fake-id"}},chapterRuntime:{1:{durationMs:1}}},cloud:{token:"fake-cloud"},extra:{future:[1,2]}});
function disk(raw){let value=raw,writes=0,fail=false;return {getItem(k){assert.equal(k,key);return value},setItem(k,v){assert.equal(k,key);if(fail)throw Error("quota");writes++;value=v},inspect:()=>value,writes:()=>writes,fail:v=>fail=v}}
for(const version of [3,4])test("v"+version+" legacy load/save equivalent across books",()=>{
 for(const slug of [B.IV,B.V,B.VI]){
  const raw=JSON.stringify(fixture(version,slug)),s=disk(raw);
  const old=B.migrate(JSON.parse(raw)||{}),now=P.load(s,key,{},B);
  assert.equal(JSON.stringify(now),JSON.stringify(old));assert.equal(s.writes(),0);
  B.persistActive(old);P.save(s,key,now,B);assert.equal(s.inspect(),JSON.stringify(old));assert.equal(s.writes(),1);
  assert.equal(now.spotify.accessToken,"fake-token");assert.equal(now.cloud.token,"fake-cloud");assert.equal(now.books[B.IV].done[1].unknown.future,1);assert.equal(now.extra.future[1],2);
  assert.equal(JSON.stringify(P.load(s,key,{},B)),JSON.stringify(B.migrate(JSON.parse(s.inspect()))));
 }
});
test("missing storage retains legacy fallback; malformed JSON fails without write",()=>{
 const s=disk(null),fallback={done:{1:{minutes:5}}};assert.equal(P.load(s,key,copy(fallback),B).done[1].minutes,5);assert.equal(s.writes(),0);
 const bad=disk("{");assert.throws(()=>P.load(bad,key,{},B));assert.equal(bad.inspect(),"{");assert.equal(bad.writes(),0);
});
test("storage failure propagates, disk unchanged, retry single commit",()=>{
 const s=disk(JSON.stringify(fixture(4,B.VI))),state=P.load(s,key,{},B),before=s.inspect();state.done[24]={minutes:9};s.fail(true);assert.throws(()=>P.save(s,key,state,B),/quota/);assert.equal(s.inspect(),before);assert.equal(s.writes(),0);s.fail(false);P.save(s,key,state,B);assert.equal(s.writes(),1);assert.equal(P.load(s,key,{},B).done[24].minutes,9);
});
test("production wiring loads module before state and precaches it",()=>{
 const html=read("index.html"),sw=read("sw.js"),a=html.indexOf('src="./scripts/local-persistence.js"');
 assert(a>=0&&a<html.indexOf("let state=HSPersistence.load"));assert.match(html,/KEY="heresy-score-v01"/);assert.match(html,/function save\(\)\{HSPersistence\.save\(localStorage,KEY,state,HSBooks\)\}/);assert(sw.includes('"./scripts/local-persistence.js"'));
});
