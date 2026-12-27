"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto"),builder=require("./build");
const clone=x=>JSON.parse(JSON.stringify(x));
function harness(initial=null){
 let time=1700000000000,raw=initial,blocked=false,failWrite=false,writes=0,tail=Promise.resolve();
 class Clock extends Date{static now(){return time}}
 const w={};vm.runInNewContext(builder.domain(),{window:w,Date:Clock});
 const api=w.HSLegionLocal,R=w.HSBookRegistry;
 const storage={getItem(k){assert.equal(k,api.KEY);return raw},setItem(k,v){assert.equal(k,api.KEY);if(failWrite)throw Error("quota");raw=v;writes++}};
 const locks={request(k,options,fn){assert.equal(k,api.KEY);assert.equal(options.mode,"exclusive");const p=tail.then(fn);tail=p.catch(()=>{});return p}};
 const create=(noLock=false)=>api.create({storage,locks:noLock?undefined:locks,uuid:()=>crypto.randomUUID(),now:()=>time});
 return {api,R,storage,locks,create,tick:(ms)=>time+=ms,raw:()=>raw,writeCount:()=>writes,fail:on=>failWrite=on,replace:v=>raw=v};
}
const call=(r,name,book,unit,note)=>r.command(name,book,unit,r.token(),note);
const flow=r=>r.snapshot().flow;
const action=(r,n,note)=>call(r,n,flow(r).book,flow(r).unit,note);
test("94 units, 27 Legion units distinct by Part, historical registry not modified by opt-in",()=>{
 const h=harness(),b=h.R.get("legion");assert.equal(b.unitCount,27);assert.equal(b.chapterCount,25);
 assert.equal(h.R.unitById("legion","p1-ch01").index,2);assert.equal(h.R.unitById("legion","p2-ch01").index,15);
 assert.equal(h.R.unitById("legion","opening").index,1);assert.equal(h.R.unitById("legion","epilogue").index,27);
 const all=h.R.list().flatMap(b=>b.units.map(u=>[b.slug,u.id,h.R.playlistKey(b.slug,u.index)]));assert.equal(all.length,94);assert.equal(new Set(all.map(x=>x[2])).size,94);
 const hist=require("../../docs/ARQ01D1_BUILD_AUDIT.json").units;
 assert.deepEqual(clone(all.slice(0,67)),hist.map(u=>[u.book,u.id,u.playlistKey]));
 const base={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../../scripts/book-registry.js"),"utf8"),{window:base});assert.equal(base.HSBookRegistry.list().length,3);
});
test("begin/pause/resume/finish through existing engine; exact elapsed, reload, note, switch books",async()=>{
 const h=harness();let r=h.create();assert.equal(flow(r).book,"legion");
 assert.equal(await call(r,"selectUnit","legion","p1-ch03"),true);assert.equal(await action(r,"start"),true);
 h.tick(61000);assert.equal(r.elapsed(),61000);r=h.create();assert.equal(flow(r).unit,"p1-ch03");assert.equal(r.elapsed(),61000);
 assert.equal(await action(r,"pause"),true);h.tick(180000);r=h.create();assert.equal(r.elapsed(),61000);
 assert.equal(await call(r,"selectBook","fulgrim","chapter-1"),false);assert.equal(await action(r,"resume"),true);h.tick(2000);
 assert.equal(await action(r,"finish"),true);assert.equal(r.selectedRecord().musicTelemetry.readDurationMs,63000);assert.equal(r.selectedRecord().cloudSynced,false);
 assert.equal(await action(r,"note","Nota <b>fictícia</b>"),true);r=h.create();assert.equal(r.history()[0].record.notes,"Nota <b>fictícia</b>");
 assert.equal(await call(r,"selectBook","fulgrim","chapter-1"),true);assert.equal(r.history().length,0);
 assert.equal(await action(r,"start"),true);h.tick(2000);assert.equal(await action(r,"finish"),true);
 assert.equal(await call(r,"selectBook","legion","p1-ch03"),true);assert.equal(r.history().length,1);
 const restored=JSON.parse(h.raw());assert.equal(restored.reading.books.legion.done[4].notes,"Nota <b>fictícia</b>");assert.equal(restored.reading.books.fulgrim.done[1].musicTelemetry.readDurationMs,2000);
 assert.equal(restored.reading.books.legion.done[4].musicTelemetry.readDurationMs,63000);
 assert.equal(r.snapshot().snapshot.books.find(b=>b.id==="legion").confirmed,null);
});
test("duplicate, stale tab, wrong book/unit, unsupported commands and completion cannot overwrite",async()=>{
 const h=harness(),a=h.create(),b=h.create();const t=a.token();const [x,y,z]=await Promise.all([
  a.command("start","legion","opening",t),a.command("start","legion","opening",t),action(b,"start")
 ]);assert.equal([x,y,z].filter(Boolean).length,1);assert.equal(h.writeCount(),1);assert.equal(b.available(),false);
 assert.equal(await call(a,"finish","fulgrim","chapter-1"),false);assert.equal(await call(a,"finish","legion","p2-ch01"),false);
 for(const n of ["sync","reopen","cancel","log","push","verify"])assert.equal(await action(a,n),false);
 h.tick(5000);assert.equal(await action(a,"finish"),true);const before=h.raw();assert.equal(await action(a,"start"),false);assert.equal(await action(a,"finish"),false);assert.equal(h.raw(),before);
});
test("quota failure and regressing clock preserve snapshot; missing Web Locks disables writes",async()=>{
 const h=harness(),r=h.create();await action(r,"start");h.tick(1000);const before=h.raw();h.fail(true);assert.equal(await action(r,"pause"),false);assert.equal(h.raw(),before);h.fail(false);
 h.tick(-2000);assert.equal(await action(r,"pause"),false);assert.equal(h.raw(),before);h.tick(3000);assert.equal(await action(r,"pause"),true);
 const ro=h.create(true);assert.equal(ro.available(),false);assert.equal(await action(ro,"finish"),false);
});
test("backup exact roundtrip for filled books + active paused session; occupied, malformed, unknown and duplicates blocked",async()=>{
 const a=harness(),r=a.create();await call(r,"selectUnit","legion","p1-ch01");await action(r,"start");a.tick(8000);await action(r,"finish");await action(r,"note","exemplo");await call(r,"selectUnit","legion","p2-ch01");await action(r,"start");a.tick(1000);await action(r,"pause");
 const exported=r.exportBackup();assert.equal(exported,a.raw());
 await assert.rejects(r.restoreBackup(exported));assert.equal(a.raw(),exported);
 const b=harness(),dest=b.create();await dest.restoreBackup(exported);assert.equal(b.raw(),exported);const loaded=b.create();assert.equal(flow(loaded).unit,"p2-ch01");assert.equal(flow(loaded).session.paused,true);assert.equal(loaded.history()[0].record.notes,"exemplo");
 for(const mutate of [p=>p.reading.books.legion.done[2].notes=123,p=>p.reading.cloud={},p=>p.reading.books.legion.done[2].cloudSynced=true,p=>p.reading.books.legion.done[2].unknown=0,p=>p.reading.active.chapter=5,p=>p.reading.books.fulgrim.active=p.reading.active,p=>p.reading.books.legion.done[99]=p.reading.books.legion.done[2],p=>p.reading.books.legion.spotifyAuditSnapshot={playlist:"secret"}]){
  const c=harness(),empty=c.create(),n=JSON.parse(exported);mutate(n);await assert.rejects(empty.restoreBackup(JSON.stringify(n)));assert.equal(c.raw(),null);
 }
 const c=harness();await assert.rejects(c.create().restoreBackup(exported.replace('"format":','"format":"bad","format":')));assert.equal(c.raw(),null);
 const d=harness("{invalid");assert.throws(()=>d.create());assert.equal(d.raw(),"{invalid");
});
test("catalog C03 arithmetic and provisional pace are not approval; no Spotify verification or protected content",()=>{
 const score=require("../../docs/LEGION_V020_C03_SCORE_DRAFT.json");let t=0;
 for(const cue of score.cues){assert.equal(cue.cumulativeStartApproxSeconds,t);t+=cue.catalogDurationApproxSeconds}
 assert.equal(t,score.withOptionalTailApproxSeconds);assert.equal(t-score.cues.at(-1).catalogDurationApproxSeconds,score.mainPlaylistLengthApproxSeconds);
 assert.equal(score.spotifyVerified,false);assert.equal(score.fullTrackListeningApproved,false);assert.equal(score.requiresPrivateSourceReanchor,true);
});
test("two deterministic allowlisted PWA generations; original symbolic pixels only, no narrative or score draft",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-legion-contracts-"));
 try{const a=builder.build(path.join(tmp,"a")),b=builder.build(path.join(tmp,"b"));assert.deepEqual(clone(a),clone(b));
  assert.equal(Object.keys(a.versions["1"]).length,14);assert.equal(Object.keys(a.versions["2"]).length,14);
  for(const v of ["1","2"]){const manifest=JSON.parse(fs.readFileSync(path.join(tmp,"a","shell-"+v,"app.webmanifest"),"utf8"));assert.equal(manifest.short_name,"Archivum 20i");assert.equal(manifest.name,"Heresy Score · Archivum 0.20 Integrado");const js=fs.readFileSync(path.join(tmp,"a","shell-"+v,"reader.js"),"utf8");assert(!js.includes("Goa"));assert(!js.includes("wordCountApprox"))}
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test("wrong start, reopen, recovery and second finish retain prior evidence",async()=>{
 const h=harness(),r=h.create();
 for(const name of ["start","pause","cancel"])assert.equal(await action(r,name),true,name);
 assert.equal(r.history().length,0);
 assert.equal(JSON.parse(h.raw()).reading.books.legion.cancelled.length,1);
 await action(r,"start");h.tick(3200);await action(r,"finish");await action(r,"note","original");
 assert.equal(await action(r,"reopen"),true);
 const restored=h.create();
 assert.equal(flow(restored).session.elapsedMs,3200);
 assert.equal(restored.history().length,0);
 assert.equal(await action(restored,"resume"),true);h.tick(800);
 assert.equal(await action(restored,"finish"),true);
 const book=JSON.parse(h.raw()).reading.books.legion;
 assert.equal(book.superseded[0].record.musicTelemetry.readDurationMs,3200);
 assert.equal(book.done[1].musicTelemetry.readDurationMs,4000);
 assert.equal(book.done[1].notes,"original");
 h.tick(48*3600000+1);
 assert.equal(await action(restored,"reopen"),false);
 const other=harness();
 await assert.rejects(other.create().restoreBackup(h.raw().replace("hs-archivum-backup-020","heresy-score-legion-local-1")));
});
test("active annotations survive pause, restore, resume, finish and cancelled reopen without double counting",async()=>{
 const h=harness(),r=h.create();
 assert.equal(await action(r,"start"),true);
 h.tick(5000);
 assert.equal(await action(r,"note","Primeira anotação"),true);
 assert.equal(h.create().activeNote(),"Primeira anotação");
 assert.equal(await action(r,"pause","Texto da pausa"),true);
 assert.equal(r.history().length,0);
 const copy=harness();copy.tick(5000);
 await copy.create().restoreBackup(r.exportBackup());
 const restored=copy.create();assert.equal(restored.activeNote(),"Texto da pausa");
 copy.tick(30000);assert.equal(await action(restored,"note","Em pausa"),true);
 assert.equal(await action(restored,"resume"),true);assert.equal(restored.activeNote(),"Em pausa");
 copy.tick(1500);assert.equal(await action(restored,"finish","Revisada"),true);
 const record=restored.selectedRecord();
 assert.equal(record.notes,"Revisada");assert.equal(record.musicTelemetry.readDurationMs,6500);
 assert.equal(await action(restored,"reopen"),true);assert.equal(restored.activeNote(),"Revisada");
 assert.equal(await action(restored,"cancel","Rascunho alternativo"),true);
 assert.deepEqual(restored.selectedRecord(),record);
 assert.equal(JSON.parse(copy.raw()).reading.books.legion.cancelled[0].notes,"Rascunho alternativo");
});
test("local feedback fields round-trip, reject tampering and survive reopening with deliberate note deletion",async()=>{
 const h=harness(),r=h.create();
 await action(r,"start");h.tick(5000);await action(r,"finish");
 const ratings={intensity:"Fraca",length:"Curta",opening:"Adequada",peak:"Excessiva",ending:"Fraca",ambience:"Adequada",transitions:"Atrasadas"};
 const save=value=>r.command("note",flow(r).book,flow(r).unit,r.token(),"Sintética",value);
 assert.equal(await save(ratings),true);
 const before=r.exportBackup();
 for(const bad of [{intensity:"Não ouvi",peak:"Fraca"},{unknown:"Adequada"},{length:23},{peak:""},null,[],{transitions:"inválida"}]){
  assert.equal(await save(bad),false);assert.equal(h.raw(),before);
 }
 assert.equal(await save("Não ouvi"),true);
 assert.equal(r.selectedRecord().peak,"Sem avaliação");
 const target=harness();target.tick(5000);
 await target.create().restoreBackup(before);
 const x=target.create();
 assert.equal(await call(x,"selectUnit","legion","opening"),true);
 assert.equal(await action(x,"reopen"),true);
 assert.equal(await action(x,"finish",""),true);
 const done=x.selectedRecord();
 assert.equal(done.notes,"");
 for(const [k,v] of Object.entries(ratings))assert.equal(done[k],v);
 assert.equal(JSON.parse(target.raw()).reading.books.legion.superseded[0].record.notes,"Sintética");
 await assert.rejects(harness().create().restoreBackup(before.replaceAll("Atrasadas","Outro valor")));
});
test("session annotation and timer commit together or both remain unchanged",async()=>{
 const h=harness(),r=h.create();
 await action(r,"start");await action(r,"note","Conservar");
 const before=r.exportBackup();
 for(const value of ["a".repeat(4001),12,null,{}])assert.equal(await action(r,"pause",value),false);
 assert.equal(await r.command("note","legion","opening",r.token(),"novo",{peak:"Adequada"}),false);
 assert.equal(await call(r,"note","legion","p1-ch04","outro"),false);
 h.fail(true);assert.equal(await action(r,"pause","Outro texto"),false);h.fail(false);
 assert.equal(r.activeNote(),"Conservar");assert.equal(flow(r).session.paused,false);
 assert.equal(h.raw(),before);
 await assert.rejects(harness().create().restoreBackup(before.replaceAll('"Conservar"','null')));
});
test("per-unit links survive restore, reject injected URLs and cannot switch during reading",async()=>{
 const h=harness(),a=h.create(),id="a".repeat(22);
 assert.equal(await a.setLink("https://invalid",a.token()),false);
 const prior=a.token();
 assert.equal(await a.setLink(id,prior),true);
 assert.equal(await a.setLink(null,prior),false);
 await action(a,"start");
 assert.equal(await a.setLink(null,a.token()),false);
 assert.equal(await action(a,"bookmark",{playlistId:id,uri:"invalid",positionMs:0}),false);
 const b=harness();await b.create().restoreBackup(a.exportBackup());
 const restored=b.create();
 assert.equal(restored.linked(),id);
 await action(restored,"pause");await action(restored,"cancel");
 await call(restored,"selectUnit","legion","p2-ch03");
 assert.equal(restored.linked(),null);
 const forged=JSON.parse(a.exportBackup());
 forged.links["legion:p1-ch90"]=id;
 await assert.rejects(harness().create().restoreBackup(JSON.stringify(forged)));
});
test("historical projection gates facts, artwork and relationships; no Legion or raw data in shell",()=>{
 const {project}=require("./archive-server"),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"archivum-qa-"));
 try{
  const dir=path.join(tmp,"app");builder.build(dir);
  assert(!fs.existsSync(path.join(dir,"archive.json")));
  const data=builder.sourceArchive();
  for(const prefix of [0,-1,1.1,26,"1",null])assert.equal(project(data,"fulgrim",prefix),null);
  assert.equal(project(data,"legion",1),null);
  const first=project(data,"fulgrim",1),later=project(data,"fulgrim",5);
  assert(first.cards.some(c=>c.painting));
  assert(later.cards.filter(c=>c.painting).length>first.cards.filter(c=>c.painting).length);
  for(const [name,art] of Object.entries(data.paintings)){
   if(art.from>1)assert(!JSON.stringify(first).includes(art.webp));
  }
  assert(!JSON.stringify(later).includes("https://"));
  assert.equal(project(data,"flight-of-the-eisenstein",18),null);
  assert.equal(project(data,"descent-of-angels",6).cards.length,16);
  assert.equal(project(data,"descent-of-angels",8).cards.length,19);
  for(const book of Object.keys(data.books)){
   for(const n of [1,2,3,4,6,7,8,17]){
    const x=project(data,book,n);
    assert(x.cards.length);
    for(const c of x.cards){assert(c.unlock<=n);assert(c.facts.every(f=>f.ch<=n))}
    if(n<4||book!=="descent-of-angels")assert(!x.places&&!x.portraits);
   }
  }
  for(const gen of ["1","2"]){
   for(const file of ["index.html","reader.js","sw.js","app.webmanifest"]){
    const s=fs.readFileSync(path.join(dir,"shell-"+gen,file),"utf8");
    assert(!s.includes("Aldurukh")&&!s.includes("Mortarion")&&!s.includes("caliban-characters")&&!s.includes("supabase.co"));
   }
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test("timed markers survive pause, reopen and backup without recording while paused",async()=>{
 const h=harness(),r=h.create();
 await action(r,"start");h.tick(11000);
 assert.equal(await action(r,"scene","unexpected"),false);
 assert.equal(await action(r,"scene","need-action"),true);
 await action(r,"pause");
 assert.equal(await action(r,"scene","need-calm"),false);
 await action(r,"finish");
 assert.equal(await action(r,"reopen"),true);
 await action(r,"finish");
 const loaded=harness(r.exportBackup()).create();
 const marks=loaded.history()[0].record.sceneMarkers;
 assert.equal(marks.length,1);assert.equal(marks[0].elapsedMs,11000);
});
test("gap recovery is same-profile, idempotent, stale-safe and atomic",async()=>{
 const h=harness(),r=h.create();
 assert(await action(r,"start"));h.tick(75000);assert(await action(r,"finish","retida"));
 const before=r.exportBackup(),backup=JSON.parse(before);
 const record=backup.reading.done[1];
 backup.reading.books.fulgrim.done[1]=clone(record);
 record.notes=backup.reading.books.legion.done[1].notes="conflito";
 const text=JSON.stringify(backup),stale=h.create();
 await assert.rejects(r.recoverMissing(JSON.stringify({...backup,id:crypto.randomUUID()})));
 h.fail(true);await assert.rejects(r.recoverMissing(text));h.fail(false);
 assert.equal(h.raw(),before);
 assert.equal(await r.recoverMissing(text),1);
 assert.equal(await r.recoverMissing(text),0);
 await assert.rejects(stale.recoverMissing(text));
 assert.equal(r.stats("fulgrim").total,75000);
 assert.equal(h.create().history()[0].record.notes,"retida");
 assert(await call(r,"selectUnit","legion","p1-ch05"));assert(await action(r,"start"));
 await assert.rejects(r.recoverMissing(text));
});
test("a corrected track verdict replaces the old one in history and backup",async()=>{
 const h=harness(),r=h.create();
 await action(r,"start");
 for(const verdict of ["Encaixou","Fora de cena"]){
  h.tick(2000);
  assert(await action(r,"mark",{uri:"spotify:track:"+"b".repeat(22),title:"Teste",artist:"A",verdict}));
 }
 await action(r,"finish");
 const dest=harness();await dest.create().restoreBackup(r.exportBackup());
 const marks=dest.create().history()[0].record.trackFeedback;
 assert.equal(marks.length,1);assert.equal(marks[0].verdict,"Fora de cena");
 assert.equal(marks[0].elapsedMs,4000);
});
test("host projects only aggregate musical evidence and keeps missing links separate from alignment",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-editorial-"));
 try{
  const dir=path.join(tmp,"pilot"),manifest=builder.build(dir);
  const {review}=builder.hostData(manifest);
  assert(!fs.existsSync(path.join(dir,"archive.json")));
  const aligned=review("descent-of-angels",17);
  assert(aligned.previousDrift>150&&aligned.drift<aligned.previousDrift);
  assert.equal(aligned.aligned,true);assert.equal(aligned.approved,0);
  assert(aligned.families>0&&aligned.recurring>0&&aligned.critical>0);
  assert.equal(review("legion",6).count,13);
  assert.equal(review("legion",6).aligned,null);
  assert.equal(review("legion",10).count,0);
  assert.equal(review("legion",28),null);
  assert.deepEqual(review("legion",4).paces.map(([ppm])=>ppm),[135,145,165]);
  for(const unit of manifest.units){
   const row=review(unit.book,unit.index);
   assert(row&&Object.values(row).every(v=>v===null||typeof v==="boolean"||Number.isFinite(v)||v===row.paces&&v.flat().every(Number.isFinite)));
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test("Archivum 26 -> 27 preserves unit identities, sessions, snapshots, history and links without auto-writing",async()=>{
 const h=harness(),r=h.create(),old=h.api.fresh(crypto.randomUUID()),s=old.reading,b=s.books.legion;
 // Real engine record shapes, assigned the numeric positions used by the previous release.
 await action(r,"start");h.tick(7000);await action(r,"finish","sample");
 const sample=JSON.parse(r.exportBackup()).reading.books.legion.recentFinishSnapshot;
 old.format="hs-archivum-backup-020";old.revision=11;b.chapterCount=26;
 const ids=["opening",...Array.from({length:24},(_,n)=>"p"+(n<12?1:2)+"-ch"+String(n%12+1).padStart(2,"0")),"epilogue"];
 const tag="z".repeat(22);
 old.links={"legion:p2-ch01":tag};
 b.done=s.done=Object.fromEntries(ids.map((id,i)=>[i+1,{...clone(r.history()[0].record),notes:id}]));
 b.status="completed";
 b.recentFinishSnapshot={...sample,chapter:26,active:{...sample.active,chapter:26}};
 b.cancelled=[{...sample.active,chapter:14,paused:true,pausedAt:sample.closedAt}];
 b.superseded=[{chapter:16,record:clone(b.done[16])}];
 const text=JSON.stringify(old),dest=harness(text),reader=dest.create(),encoded=reader.exportBackup();
 assert.equal(dest.raw(),text);assert.equal(dest.writeCount(),0);
 const next=JSON.parse(encoded),book=next.reading.books.legion;
 assert.equal(next.id,old.id);assert.equal(next.revision,11);
 assert.equal(book.chapterCount,27);assert.equal(book.done[14],undefined);
 assert.equal(book.recentFinishSnapshot.chapter,27);assert.equal(book.recentFinishSnapshot.active.chapter,27);
 assert.equal(book.cancelled[0].chapter,15);assert.equal(book.superseded[0].chapter,17);
 for(const {id,record} of reader.history())assert.equal(record.notes,id);
 assert.equal(reader.history().length,26);assert.equal(flow(reader).unit,"p1-ch13");
 assert.equal(reader.linked(),null);assert.equal(reader.linked("legion","p2-ch01"),tag);
 assert.equal(harness(encoded).create().exportBackup(),encoded);
 const blank=harness();await blank.create().restoreBackup(text);
 assert.equal(blank.raw(),encoded);assert.equal(await blank.create().recoverMissing(text),0);
 const pending=clone(old),state=pending.reading,legion=state.books.legion;
 delete legion.recentFinishSnapshot;legion.status="not-started";
 legion.pendingReopens={"14":{record:legion.done[14],reopenedAt:new Date(sample.closedAt).toISOString()}};
 delete legion.done[14];state.done=legion.done;
 state.active=legion.active={...b.cancelled[0],elapsedMs:7000,notes:"draft",
  lastSpotifyProgress:{uri:"spotify:track:"+tag,playlistId:tag,capturedAt:sample.closedAt,positionMs:1234}};
 const resumed=harness(JSON.stringify(pending));resumed.tick(8000);const active=resumed.create();
 assert.equal(flow(active).unit,"p2-ch01");assert.equal(active.activeNote(),"draft");assert.equal(active.bookmark().positionMs,1234);
 assert(await action(active,"cancel"));assert.equal(active.selectedRecord().notes,"p2-ch01");
 for(const corrupt of [p=>p.reading.books.legion.chapterCount=27,p=>p.links["legion:p1-ch13"]=tag,
  p=>p.reading.done[14].notes="conflict",p=>p.reading.books.legion.cancelled[0].chapter=27]){
  const invalid=clone(old);corrupt(invalid);assert.throws(()=>h.api.parse(JSON.stringify(invalid)));
 }
});
