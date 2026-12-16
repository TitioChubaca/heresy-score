"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const w={};vm.runInNewContext(read("scripts/book-registry.js")+read("scripts/book-state.js"),{window:w});
const R=w.HSBookRegistry,B=w.HSBooks;
const clone=x=>JSON.parse(JSON.stringify(x));
test("registry matches all supported legacy slugs, titles, positions and unit counts",()=>{
 const legacy=B.migrate({});
 assert.deepEqual(clone(R.list().map(b=>b.slug)),clone(B.validSlugs));
 assert.deepEqual(clone(R.list().map(b=>b.order)),[4,5,6]);
 for(const b of R.list()){assert.equal(b.title,legacy.books[b.slug].title);assert.equal(b.unitCount,legacy.books[b.slug].chapterCount);assert.equal(b.seriesId,"horus-heresy");assert.equal(b.themeId,"warhammer-30k")}
 assert.equal(R.get(B.VI).chapterCount,23);
});
test("all 67 legacy unit labels and playlist keys unchanged",()=>{
 let total=0;
 for(const b of R.list())for(const u of b.units){
  assert.equal(u.label,B.unitLabel(b.slug,u.index));assert.equal(R.playlistKey(b.slug,u.index),b.slug+":"+u.index);
  assert.equal(R.unitById(b.slug,u.id),u);assert.equal(R.unit(b.slug,u.index),u);total++;
 }
 assert.equal(total,67);assert.equal(R.unit(B.VI,1).kind,"prelude");assert.equal(R.unit(B.VI,2).chapterNumber,1);assert.equal(R.unit(B.VI,24).chapterNumber,23);assert.equal(R.unit(B.VI,25).kind,"aftermath");
});
test("unknown books and invalid unit indices fail closed",()=>{
 for(const n of [0,-1,26,1.5,NaN,Infinity,"1",null]){assert.equal(R.unit(B.VI,n),null);assert.equal(R.playlistKey(B.VI,n),null)}
 for(const x of ["unknown","__proto__","constructor",null]){assert.equal(R.get(x),null);assert.equal(R.unit(x,1),null);assert.equal(R.unitById(x,"chapter-1"),null)}
});
const fake=()=>({series:[{id:"test-series",title:"Synthetic series",universeId:"test-universe",defaultThemeId:"test-theme"}],books:[{slug:"test-book",title:"Synthetic book",author:"Synthetic author",seriesId:"test-series",order:1,volumeLabel:"1",units:[{index:1,id:"prologue",kind:"prologue",chapterNumber:null,label:"Prologue"},{index:2,id:"chapter-1",kind:"chapter",chapterNumber:1,label:"Chapter 1"},{index:3,id:"epilogue",kind:"epilogue",chapterNumber:null,label:"Epilogue"}]}]});
test("synthetic collection supports different universe, theme and unit types in isolation",()=>{
 const input=fake(),r=R.createRegistry(input),b=r.get("test-book");assert.equal(b.unitCount,3);assert.equal(b.chapterCount,1);assert.equal(b.themeId,"test-theme");assert.equal(r.series("test-series").universeId,"test-universe");assert.equal(r.playlistKey("test-book",2),"test-book:2");assert.equal(R.get("test-book"),null);assert.equal(R.list().length,3);
 input.books[0].title="changed";assert.equal(b.title,"Synthetic book");
});
test("series ordering and optional theme override are independent of global order",()=>{
 const input=fake();const other=clone(input.books[0]);other.slug="test-other";other.order=2;other.themeId="other-theme";input.books.unshift(other);
 const r=R.createRegistry(input);assert.deepEqual(clone(r.list("test-series").map(b=>b.slug)),["test-book","test-other"]);assert.equal(r.get("test-other").themeId,"other-theme");assert.equal(r.list("absent").length,0);
});
test("invalid and duplicate identities or unit sequences rejected",()=>{
 for(const mutate of [
  x=>x.series.push(clone(x.series[0])),x=>x.books.push(clone(x.books[0])),x=>x.books[0].seriesId="missing",
  x=>{const b=clone(x.books[0]);b.slug="another";x.books.push(b)},x=>x.books[0].units[1].index=3,
  x=>x.books[0].units[1].id="prologue",x=>x.books[0].units[0].chapterNumber=1,
  x=>x.books[0].units[1].chapterNumber=0,x=>x.books[0].units[1].kind="unknown",
  x=>x.books[0].units=[],x=>x.books[0].slug="bad:slug",x=>x.books[0].themeId="../private",
  x=>x.books[0].units.push({index:4,id:"duplicate-chapter",kind:"chapter",chapterNumber:1,label:"duplicate"})
 ]){const input=fake();mutate(input);assert.throws(()=>R.createRegistry(input),/Book registry:/)}
});
test("metadata immutable and private fields discarded; no state or source payload",()=>{
 const input=fake();input.books[0].notes="SYNTH_PRIVATE";input.books[0].accessToken="SYNTH_SECRET";input.books[0].units[0].sourceText="SYNTH_TEXT";
 const r=R.createRegistry(input),b=r.get("test-book");assert(!JSON.stringify(b).includes("SYNTH_"));assert(Object.isFrozen(b));assert(Object.isFrozen(b.units));assert(Object.isFrozen(b.units[0]));assert.throws(()=>{b.title="changed"});assert.throws(()=>b.units.push({}));
});
test("registry lookup never changes synthetic history, playlists, configuration or legacy migration",()=>{
 const state=B.migrate({activeBookSlug:B.V,books:{[B.V]:{done:{1:{minutes:10,notes:"keep"}}}},spotify:{playlists:{[B.V+":1"]:{id:"fake"}},accessToken:"fake-token"},cloud:{token:"fake-cloud"}});
 const before=JSON.stringify(state);for(const b of R.list())for(const u of b.units)R.playlistKey(b.slug,u.index);
 assert.equal(JSON.stringify(state),before);B.switchBook(state,B.VI);B.switchBook(state,B.V);assert.equal(state.done[1].notes,"keep");assert.equal(state.spotify.playlists[R.playlistKey(B.V,1)].id,"fake");assert.equal(state.cloud.token,"fake-cloud");assert.equal(state.schemaVersion,4);
});
