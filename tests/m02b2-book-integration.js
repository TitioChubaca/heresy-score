"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{execFileSync}=require("node:child_process");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8"),old=f=>execFileSync("git",["show","63ca08d63a9221a4599d38fa92caa87e491d56ed:"+f],{cwd:root,encoding:"utf8"});
const w={};vm.runInNewContext(read("scripts/book-registry.js")+read("scripts/book-state.js")+read("scripts/local-persistence.js"),{window:w});
const B=w.HSBooks,R=w.HSBookRegistry,P=w.HSPersistence,prior={};vm.runInNewContext(old("scripts/book-state.js"),{window:prior});const L=prior.HSBooks;
const copy=x=>JSON.parse(JSON.stringify(x));
test("exact legacy migration and persistence parity across versions, books and unusual counts",()=>{
 for(const version of [3,4])for(const slug of [...B.validSlugs,"unknown"])for(const count of [undefined,null,12,25]){
  const raw={schemaVersion:version,activeBookSlug:slug,done:{1:{minutes:5}},books:{[B.V]:{chapterCount:count,done:{1:{minutes:9}},unknown:true},[B.VI]:{done:{25:{minutes:4}},active:{chapter:2,paused:true,elapsedMs:123}}},spotify:{playlists:{[B.V+":1"]:{id:"fake"}},accessToken:"fake"},cloud:{token:"fake"},extra:{keep:true}};
  const a=B.migrate(copy(raw)),b=L.migrate(copy(raw));assert.equal(JSON.stringify(a),JSON.stringify(b));B.persistActive(a);L.persistActive(b);assert.equal(JSON.stringify(a),JSON.stringify(b));
 }
});
test("all unit labels and actual playlist display names match independent legacy implementation",()=>{
 const extract=s=>s.slice(s.indexOf("function spotifyPlaylistDisplayName("),s.indexOf("async function spotifyEnsurePlaylist("));
 const a={HSBooks:B},b={HSBooks:L};vm.runInNewContext(extract(read("index.html")),a);vm.runInNewContext(extract(old("index.html")),b);
 for(const book of R.list())for(const u of book.units){assert.equal(a.spotifyPlaylistDisplayName(book.slug,u.index),b.spotifyPlaylistDisplayName(book.slug,u.index));assert.equal(B.unitLabel(book.slug,String(u.index)),L.unitLabel(book.slug,String(u.index)));assert.equal(R.playlistKey(book.slug,u.index),book.slug+":"+u.index)}
 for(const slug of [...B.validSlugs,"unknown"])for(const n of [0,2.5,26,undefined,null])assert.equal(B.unitLabel(slug,n),L.unitLabel(slug,n));
});
test("alternate universe uses actual state engine, switch, save, reload and resume",()=>{
 const reg=R.createRegistry({series:[{id:"synthetic",title:"Synthetic",universeId:"other",defaultThemeId:"other"}],books:[{slug:"fake-one",title:"One",author:"Test",seriesId:"synthetic",order:1,volumeLabel:"1",units:[{index:1,id:"prologue",kind:"prologue",chapterNumber:null,label:"Prologue"}]},{slug:"fake-two",title:"Two",author:"Test",seriesId:"synthetic",order:2,volumeLabel:"2",units:[{index:1,id:"chapter-1",kind:"chapter",chapterNumber:1,label:"Chapter 1"}]}]});
 const engine=B.createBookState(reg),state=engine.migrate({spotify:{playlists:{"fake-one:1":{id:"fake"}}}});assert.equal(state.activeBookSlug,"fake-one");assert.equal(engine.unitLabel("fake-one",1),"Prologue");state.done[1]={minutes:7};engine.switchBook(state,"fake-two");state.active={chapter:1,paused:true,elapsedMs:7000};let disk;const storage={setItem(k,v){disk=v},getItem(){return disk}};P.save(storage,"fake",state,engine);const restored=P.load(storage,"fake",{},engine);assert.equal(restored.active.elapsedMs,7000);assert.throws(()=>engine.switchBook(restored,"fake-one"));restored.active=null;engine.switchBook(restored,"fake-one");assert.equal(restored.done[1].minutes,7);assert.equal(restored.spotify.playlists["fake-one:1"].id,"fake");assert.equal(R.get("fake-one"),null);
});
test("unknown archive entries preserved but not selectable",()=>{const state=B.migrate({books:{unknown:{done:{1:{minutes:8}}}}});assert.equal(state.books.unknown.done[1].minutes,8);assert.throws(()=>B.switchBook(state,"unknown"));assert.equal(state.activeBookSlug,B.IV)});
test("registry script loaded before state and included in essential cache",()=>{const h=read("index.html"),sw=read("sw.js");assert(h.indexOf('src="./scripts/book-registry.js"')>=0);assert(h.indexOf('src="./scripts/book-registry.js"')<h.indexOf('src="./scripts/book-state.js"'));assert(sw.includes('"./scripts/book-registry.js"'));assert.deepEqual(copy(B.unitLimits()),{"flight-of-the-eisenstein":17,fulgrim:25,"descent-of-angels":25})});
