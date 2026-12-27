const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const {domain,view}=require("./build"),{project}=require("./catalog"),rows=require("./catalog.json");
const w={};vm.runInNewContext(domain(),{window:w});
const registry=w.HSBookRegistry,base=rows[0];
test("playlist belongs only to verified full unit identity",()=>{
 const c=project(registry,rows);
 assert.equal(Object.keys(c).length,5);
 assert.equal(c["legion:4"].total,3173316);
 assert(!c["legion:16"]);
 assert.deepEqual(project(registry,[{...base,catalog:"PLAYLIST_EXISTS_UNVERIFIED"}]),{});
 for(const change of [{sequenceIndex:16},{book:"other"},{unitId:"p2-ch03"},{spotifyPlaylistUri:base.spotifyPlaylistUri+"/x"},{tracksVerified:1},{durations:[-1]},{mainRuntimeMs:1}]){
  assert.throws(()=>project(registry,[{...base,...change}]));
 }
 assert.throws(()=>project(registry,[base,base]));
});

test("issue 12 order confirmations are exclusive to Legion I/5–8",()=>{
 const expected=new Map([
  [5,{id:"2jfRvtEJhRVRE80FesUinY",count:13,provisional:true}],
  [6,{id:"0FBFOlTm2DXRplGmkLNxcG",count:12,provisional:true}],
  [7,{id:"3GxL1oOUtCdlXbLhwzDlE0",count:17,provisional:true}],
  [8,{id:"4mddvxRoiHHj99CJ1OmD1P",count:9,provisional:true}],
 ]);
 const c=project(registry,rows);
 for(const b of registry.list())for(const u of b.units){
  const actual=c[registry.playlistKey(b.slug,u.index)];
  if(b.slug==="legion"&&u.id==="p1-ch03")continue;
  assert.deepEqual(actual,b.slug==="legion"&&u.part===1?expected.get(u.chapterNumber):undefined);
 }
 for(const change of [{tracksVerified:0},{editorial:"approved"},{durations:[]},{unitId:"p2-ch05"},{book:"fulgrim"}])
  assert.throws(()=>project(registry,[{...rows[1],...change}]));
});

test("a biblioteca oferece links diretos do Spotify sem expor capítulos seguintes",()=>{
 const script=view();
 assert.match(script,/function musicShelf\(m\)/);
 assert.match(script,/u\.index<=selected\.index/);
 assert.match(script,/musicShelf\(m\)/);
 assert.match(script,/m\.append\(grid\);musicShelf\(m\)/);
 assert.match(script,/Sua Biblioteca do Spotify/);
 assert.match(script,/Abrir playlist no Spotify/);
});
