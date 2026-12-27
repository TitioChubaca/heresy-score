"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const script=path.join(__dirname,"agent.cjs");
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"hs-agent-"));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const root=path.join(dir,"private"),manifest=path.join(dir,"units.json"),source=path.join(dir,"private-book.txt");
 fs.writeFileSync(manifest,JSON.stringify(["opening","p1-ch01"]));
 fs.writeFileSync(source,"TEST BOOK WITH NO REAL NOVEL CONTENT\n");
 const f=["--book","fictional-book","--edition","edition-a","--root",root];
 function cli(cmd,options=[],ok=true){const p=cp.spawnSync(process.execPath,[script,cmd,...f,...options],{encoding:"utf8"});if(ok)assert.equal(p.status,0,p.stderr);else assert.notEqual(p.status,0,p.stdout);return p}
 function artifact(stage,unit,fields={}){const d={stage,book:"fictional-book",edition:"edition-a",...(unit?{unitId:unit}:{}),evidence:{producer:"synthetic-mock"},...fields};const file=path.join(dir,"fixture-"+stage+"-"+(unit||"global")+".json");fs.writeFileSync(file,JSON.stringify(d));return file}
 return {dir,root,manifest,source,f,cli,artifact}
}
test("checkpoint state, multiunit order, private feedback, public spoiler-safe projection",t=>{
 const f=fixture(t);
 f.cli("init",["--manifest",f.manifest,"--source",f.source]);
 assert.match(f.cli("status").stdout,/"units": 2/);
 assert.match(f.cli("next").stdout,/"stage": "bible"/);
 assert.match(f.cli("submit",["--stage","map","--unit","opening","--file",f.artifact("map","opening",{scenes:[{start:0,end:1,function:"contrast"}]})],false).stderr,/Stage out of order/);
 const bible=f.artifact("bible",null,{motifs:[{id:"m1",concept:"abstract"}],principles:["contrast"]});
 f.cli("submit",["--stage","bible","--file",bible]);
 for(const unit of ["opening","p1-ch01"]){
  f.cli("submit",["--stage","map","--unit",unit,"--file",f.artifact("map",unit,{scenes:[{start:0,end:1,function:"intro"}]})]);
  f.cli("submit",["--stage","cues","--unit",unit,"--file",f.artifact("cues",unit,{cues:[{spotifyUri:"spotify:track:5hQGVKSgTsh7qaReZzVgtq",function:"texture",reason:"specific",durationMs:10000}]})]);
  f.cli("submit",["--stage","critique","--unit",unit,"--file",f.artifact("critique",unit,{findings:[{issue:"energy",result:"FIXED"}],verdict:"REVIEWED_WITH_LIMITATIONS"})]);
  f.cli("submit",["--stage","qa","--unit",unit,"--file",f.artifact("qa",unit,{checks:{temporal:"PASS",audio:"UNVERIFIED"}})]);
 }
 assert.equal(JSON.parse(f.cli("next").stdout),null);
 const feedback=f.artifact("feedback","opening",{polarity:"negative",observation:"Music too quiet during action",consent:true});
 f.cli("feedback",["--file",feedback]);
 const target=path.join(f.dir,"public.json");
 f.cli("project",["--ceiling","opening","--output",target]);
 const projection=readJson(target);
 assert.deepEqual(projection.units.map(x=>x.unitId),["opening"]);
 assert.equal(projection.units[0].temporal,"PASS");
 const encoded=JSON.stringify(projection);
 assert(!encoded.includes("Music too quiet"));
 assert(!encoded.includes("TEST BOOK"));
 assert(!encoded.includes("p1-ch01"));
 assert(!encoded.includes("m1"));
 assert.equal(readJson(path.join(f.root,"fictional-book","edition-a","reader-feedback.json")).length,1);
 assert.equal(readJson(path.join(f.root,"fictional-book","edition-a","events.json")).length,10);
});
function readJson(p){return JSON.parse(fs.readFileSync(p,"utf8"))}
test("cannot create private workspace inside public repository and refuses source-free AI claims",t=>{
 const f=fixture(t);
 f.cli("init",["--manifest",f.manifest]);
 assert.match(f.cli("next").stdout,/Private source missing/);
 assert.match(f.cli("run",["--adapter",path.join(f.dir,"not-real.js")],false).stderr,/Explicit --adapter|Not ready for adapter/);
 f.cli("project",["--output",path.join(f.dir,"public-blank.json")]);
 assert.equal(readJson(path.join(f.dir,"public-blank.json")).units.length,0);
 const p=cp.spawnSync(process.execPath,[script,"init","--book","bad","--root",path.join(__dirname,"private")],{encoding:"utf8"});
 assert.notEqual(p.status,0);
});
test("rejects incorrect evidence without checkpoint promotion",t=>{
 const f=fixture(t);
 f.cli("init",["--manifest",f.manifest,"--source",f.source]);
 const invalid=f.artifact("bible",null,{principles:[]});
 assert.match(f.cli("submit",["--stage","bible","--file",invalid],false).stderr,/Music bible requires/);
 assert.match(f.cli("next").stdout,/"stage": "bible"/);
});

test("run-book handles the whole synthetic edition and resumes checkpoints without chat prompts",t=>{
 const f=fixture(t);
 f.cli("init",["--manifest",f.manifest,"--source",f.source]);
 const adapter=path.join(f.dir,"synthetic-adapter.js");
 fs.writeFileSync(adapter,`
 let text="";process.stdin.setEncoding("utf8");
 process.stdin.on("data",chunk=>text+=chunk);
 process.stdin.on("end",()=>{
 const p=JSON.parse(text),t=p.task;
 const base={stage:t.stage,book:t.book,edition:t.edition,evidence:{producer:"synthetic test adapter"}};
 if(t.unitId)base.unitId=t.unitId;
 const content=t.stage==="bible"?{motifs:[{id:"test-motif"}],principles:["Contrast"]}:
 t.stage==="map"?{scenes:[{start:0,end:1,function:"synthetic"}]}:
 t.stage==="cues"?{cues:[{spotifyUri:"spotify:track:5hQGVKSgTsh7qaReZzVgtq",durationMs:12345,function:"synthetic",reason:"non-literary test"}]}:
 t.stage==="critique"?{findings:[{issue:"synthetic",result:"FIXED"}],verdict:"REVIEWED_WITH_LIMITATIONS"}:
 {checks:{temporal:"PASS",audio:"UNVERIFIED"}};
 process.stdout.write(JSON.stringify({...base,...content}));
 });`);
 const first=f.cli("run-book",["--adapter",adapter,"--max-tasks","3"]);
 assert.match(first.stdout,/CHECKPOINT_SAVED/);
 assert.match(first.stdout,/"stage":"critique"/);
 const remaining=f.cli("run-book",["--adapter",adapter]);
 assert.match(remaining.stdout,/WORKFLOW_COMPLETE/);
 assert.equal(JSON.parse(f.cli("next").stdout),null);
 const again=f.cli("run-book",["--adapter",adapter]);
 assert.match(again.stdout,/"acceptedTasks":0/);
 const ledger=readJson(path.join(f.root,"fictional-book","edition-a","events.json"));
 assert.equal(ledger.filter(e=>e.type==="STAGE_ACCEPTED").length,9);
});

test("rejected critique rewinds cues, saves evidence and requires actual revision",t=>{
 const f=fixture(t);
 f.cli("init",["--manifest",f.manifest,"--source",f.source]);
 f.cli("submit",["--stage","bible","--file",f.artifact("bible",null,{motifs:[{id:"test"}],principles:["theme"]})]);
 f.cli("submit",["--stage","map","--unit","opening","--file",f.artifact("map","opening",{scenes:[{start:0,end:1,function:"arc"}]})]);
 const original=f.artifact("cues","opening",{cues:[{spotifyUri:"spotify:track:5hQGVKSgTsh7qaReZzVgtq",function:"arc",reason:"example",durationMs:16000}]});
 f.cli("submit",["--stage","cues","--unit","opening","--file",original]);
 const rejected=f.artifact("critique","opening",{findings:[{issue:"wrong energy"}],verdict:"REVISE"});
 assert.match(f.cli("submit",["--stage","critique","--unit","opening","--file",rejected],false).stderr,/REVISION_REWOUND/);
 assert.match(f.cli("next").stdout,/"stage": "cues"/);
 assert.match(f.cli("submit",["--stage","cues","--unit","opening","--file",original],false).stderr,/identical/);
 const revised=f.artifact("cues","opening",{cues:[{spotifyUri:"spotify:track:5hQGVKSgTsh7qaReZzVgtq",function:"arc",reason:"revised energy match",durationMs:16000}]});
 f.cli("submit",["--stage","cues","--unit","opening","--file",revised]);
 const accepted=f.artifact("critique","opening",{findings:[{issue:"wrong energy",status:"addressed"}],verdict:"REVIEWED_WITH_LIMITATIONS"});
 f.cli("submit",["--stage","critique","--unit","opening","--file",accepted]);
 const badQA=f.artifact("qa","opening",{checks:{temporal:"FAIL",audio:"UNVERIFIED"}});
 assert.match(f.cli("submit",["--stage","qa","--unit","opening","--file",badQA],false).stderr,/REVISION_REWOUND/);
 assert.match(f.cli("next").stdout,/"stage": "cues"/);
 const state=readJson(path.join(f.root,"fictional-book","edition-a","state.json"));
 assert.equal(state.revisionState.opening.attempts,2);
 assert.ok(fs.existsSync(path.join(f.root,"fictional-book","edition-a",state.revisionState.opening.reviewFile)));
});
 assert.match(f.cli("submit",["--stage","critique","--unit","opening","--file",bad],false).stderr,/CRITIQUE_BLOCKED/);
 assert.match(f.cli("next").stdout,/"stage": "critique"/);
 const good=f.artifact("critique","opening",{findings:[{issue:"action",status:"addressed"}],verdict:"REVIEWED_WITH_LIMITATIONS"});
 f.cli("submit",["--stage","critique","--unit","opening","--file",good]);
 const qa=f.artifact("qa","opening",{checks:{temporal:"FAIL",audio:"UNVERIFIED"}});
 assert.match(f.cli("submit",["--stage","qa","--unit","opening","--file",qa],false).stderr,/QA_BLOCKED/);
 assert.match(f.cli("next").stdout,/"stage": "qa"/);
});
