const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const {domain}=require("./build"),{project}=require("./catalog"),rows=require("./catalog.json");
const w={};vm.runInNewContext(domain(),{window:w});
const registry=w.HSBookRegistry,base=rows[0];
test("playlist belongs only to verified full unit identity",()=>{
 const c=project(registry,rows);
 assert.equal(Object.keys(c).length,1);
 assert.equal(c["legion:4"].total,3173316);
 assert(!c["legion:16"]);
 assert.deepEqual(project(registry,[{...base,catalog:"PLAYLIST_EXISTS_UNVERIFIED"}]),{});
 for(const change of [{sequenceIndex:16},{book:"other"},{unitId:"p2-ch03"},{spotifyPlaylistUri:base.spotifyPlaylistUri+"/x"},{tracksVerified:1},{durations:[-1]},{mainRuntimeMs:1}]){
  assert.throws(()=>project(registry,[{...base,...change}]));
 }
 assert.throws(()=>project(registry,[base,base]));
});
