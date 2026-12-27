#!/usr/bin/env node
"use strict";
/** Heresy Score — private editorial orchestration, no LLM provider or Spotify writes bundled. */
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),cp=require("node:child_process");
const ROOT=path.resolve(__dirname,"../..");
const defaultPrivate=path.join(os.homedir(),".heresy-score","music-agent");
const allowedStages=["bible","map","cues","critique","qa"];
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
function fail(message){throw Error(message)}
function flags(args){const out={};for(let i=0;i<args.length;i++){if(!args[i].startsWith("--"))fail("Unknown argument: "+args[i]);const key=args[i].slice(2);if(!key||out[key]!==undefined)fail("Repeated argument: "+key);if(!args[i+1]||args[i+1].startsWith("--"))fail("Missing value for "+key);out[key]=args[++i]}return out}
function key(x){if(!/^[a-z0-9][a-z0-9_-]{0,75}$/.test(x||""))fail("Invalid safe identifier");return x}
function inside(a,b){const r=path.relative(b,a);return r===""||(!r.startsWith(".."+path.sep)&&r!==".."&&!path.isAbsolute(r))}
function getHome(f){const h=path.resolve(f.root||defaultPrivate);if(inside(h,ROOT))fail("Private workspace cannot be inside public repo");fs.mkdirSync(h,{recursive:true,mode:0o700});return h}
function read(file){return JSON.parse(fs.readFileSync(file,"utf8"))}
function write(file,data){fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});const temp=file+"."+process.pid+".tmp";fs.writeFileSync(temp,JSON.stringify(data,null,2)+"\n",{mode:0o600,flag:"wx"});fs.renameSync(temp,file)}
function append(file,data){let a=fs.existsSync(file)?read(file):[];if(!Array.isArray(a))fail("Bad event ledger");a.push(data);write(file,a)}
function stateDir(home,book,edition){return path.join(home,key(book),key(edition))}
function load(dir){const p=path.join(dir,"state.json");if(!fs.existsSync(p))fail("Missing book. Run init first.");return read(p)}
function validateManifest(a){if(!Array.isArray(a)||!a.length||a.length>1000)fail("Manifest needs units");const seen=new Set();return a.map((u,i)=>{const id=key(typeof u==="string"?u:u?.unitId);if(seen.has(id))fail("Duplicate unit "+id);seen.add(id);return {id,index:i+1}})}
function manifest(f){const input=f.manifest?read(path.resolve(f.manifest)):read(path.join(ROOT,"docs/editorial/LEGION_STATUS.json")).units;return validateManifest(Array.isArray(input)?input:input.units)}
function init(f){const home=getHome(f),dir=stateDir(home,f.book,f.edition||"standard");if(fs.existsSync(path.join(dir,"state.json")))fail("Already initialized; use status");const units=manifest(f);fs.mkdirSync(dir,{recursive:true,mode:0o700});let source=null;
 if(f.source){const original=path.resolve(f.source);if(!fs.statSync(original).isFile())fail("Source must be file");const ext=path.extname(original).toLowerCase();if(![".mobi",".epub",".txt",".md"].includes(ext))fail("Unsupported private source");const bytes=fs.readFileSync(original),target=path.join(dir,"source"+ext);fs.writeFileSync(target,bytes,{flag:"wx",mode:0o600});source={file:target,sha256:sha(bytes),bytes:bytes.length,format:ext.slice(1)}}
 const s={schema:"hs-agent-work-1",book:key(f.book),edition:key(f.edition||"standard"),source,units,stages:{},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),policyRevision:"1.0"};
 write(path.join(dir,"state.json"),s);console.log(JSON.stringify({result:"INITIALIZED",book:s.book,units:units.length,sourceProvided:!!source,workspace:dir}))}
function task(s){if(!s.source)return {stage:"source",reason:"Private source missing; cannot do literary analysis"};if(!s.stages.bible)return {stage:"bible",book:s.book,edition:s.edition};
 for(const unit of s.units){for(const stage of ["map","cues","critique","qa"]){if(!s.stages[unit.id]?.[stage])return {stage,book:s.book,edition:s.edition,unitId:unit.id}}}
 return null}
function benchmark(){return read(path.join(ROOT,"docs/editorial/MUSIC_BENCHMARK_MULTIBOOK.json"))}
function publicStatus(s){const counts=Object.fromEntries(allowedStages.map(k=>[k,0]));for(const stage of Object.values(s.stages)){if(stage?.bible)counts.bible++;for(const name of allowedStages.slice(1))if(stage?.[name])counts[name]++}return {book:s.book,edition:s.edition,units:s.units.length,sourcePresent:!!s.source,benchmarkCases:benchmark().cases.length,completed:counts,next:task(s),runtime:"LOCAL_ORCHESTRATOR",llmProvider:"NOT_CONFIGURED"}}
function validateEvidence(stage,artifact,s,unit){
 if(!artifact||typeof artifact!=="object"||Array.isArray(artifact))fail("Stage artifact must be JSON object");
 if(artifact.stage!==stage||artifact.book!==s.book||artifact.edition!==s.edition||(unit||null)!==(artifact.unitId||null))fail("Artifact identity mismatch");
 if(!artifact.evidence||typeof artifact.evidence!=="object"||typeof artifact.evidence.producer!=="string"||!artifact.evidence.producer.trim())fail("Evidence producer required");
 const v=artifact;
 if(stage==="bible"&&(!Array.isArray(v.motifs)||!v.motifs.length||!Array.isArray(v.principles)||!v.principles.length))fail("Music bible requires motifs and principles");
 if(stage==="map"&&(!Array.isArray(v.scenes)||!v.scenes.length||v.scenes.some(x=>!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<0||x.end>1||x.end<=x.start||!x.function)))fail("Scene map invalid");
 if(stage==="cues"&&(!Array.isArray(v.cues)||!v.cues.length||v.cues.some(x=>typeof x.spotifyUri!=="string"||!/^spotify:track:[a-zA-Z0-9]{22}$/.test(x.spotifyUri)||!x.function||!x.reason||!Number.isFinite(x.durationMs)||x.durationMs<=0)))fail("Cues require exact URI, duration and reasons");
 if(stage==="critique"&&(!Array.isArray(v.findings)||!v.findings.length||!v.verdict||!["REVISE","REVIEWED_WITH_LIMITATIONS","REJECT"].includes(v.verdict)))fail("Critique missing findings/verdict");
 if(stage==="qa"&&(!v.checks||typeof v.checks!=="object"||!["PASS","FAIL","UNVERIFIED"].includes(v.checks.temporal)||!["REVIEWED","UNVERIFIED"].includes(v.checks.audio)))fail("QA requires honest temporal/audio state");
}
function submit(f){
 const home=getHome(f),dir=stateDir(home,f.book,f.edition||"standard"),s=load(dir);
 const stage=key(f.stage),unit=f.unit?key(f.unit):null;
 if(!allowedStages.includes(stage)||stage==="bible"&&unit||stage!=="bible"&&!unit)fail("Invalid stage/unit pairing");
 if(unit&&!s.units.some(x=>x.id===unit))fail("Unknown unit");
 if(s.revisionState?.[unit]?.blocked)fail("REVISION_LIMIT: manual editorial intervention required");
 const next=task(s);if(!next||next.stage!==stage||(next.unitId||null)!==unit)fail("Stage out of order. Next: "+JSON.stringify(next));
 const artifact=read(path.resolve(f.file));validateEvidence(stage,artifact,s,unit);
 // A rejected cue set must be revised, not merely critiqued again.
 const rejected=stage==="critique"&&artifact.verdict!=="REVIEWED_WITH_LIMITATIONS"||
                stage==="qa"&&artifact.checks.temporal!=="PASS";
 if(rejected){
  const attempt=(s.revisionState?.[unit]?.attempts||0)+1;
  const rel=path.join("units",unit,"review-"+stage+"-"+attempt+"-"+Date.now()+".json");
  write(path.join(dir,rel),artifact); // private review: may contain spoilers
  const before=s.stages[unit]?.cues?.sha256||null;
  if(attempt<4){
   delete s.stages[unit].cues;delete s.stages[unit].critique;delete s.stages[unit].qa;
  }
  s.revisionState??={};
  s.revisionState[unit]={attempts:attempt,reviewFile:rel,rejectedCueHash:before,blocked:attempt>=4};
  s.updatedAt=new Date().toISOString();write(path.join(dir,"state.json"),s);
  append(path.join(dir,"events.json"),{type:attempt>=4?"REVISION_LIMIT":"REVISION_REQUESTED",stage,unitId:unit,at:s.updatedAt});
  if(attempt>=4)fail("REVISION_LIMIT: four failed editorial reviews; stop and inspect privately.");
  fail("REVISION_REWOUND: "+stage+" rejected; new cue proposal required.");
 }
 const bytes=Buffer.from(JSON.stringify(artifact)),digest=sha(bytes),relative=stage==="bible"?"bible.json":path.join("units",unit,stage+".json");
 if(stage==="cues"&&s.revisionState?.[unit]?.rejectedCueHash===digest)
  fail("Revised cues are identical to the rejected version.");
 const target=path.join(dir,relative);
 if(fs.existsSync(target)){
  const oldCopy=path.join(dir,"history",unit||"global",stage+"-"+Date.now()+".json");
  fs.mkdirSync(path.dirname(oldCopy),{recursive:true,mode:0o700});
  fs.copyFileSync(target,oldCopy);
 }
 write(target,artifact);
 if(stage==="bible")s.stages.bible={file:relative,sha256:digest};
 else {s.stages[unit]??={};s.stages[unit][stage]={file:relative,sha256:digest,evidence:stage==="qa"?artifact.checks:undefined}}
 s.updatedAt=new Date().toISOString();write(path.join(dir,"state.json"),s);append(path.join(dir,"events.json"),{type:"STAGE_ACCEPTED",stage,unitId:unit,digest,at:s.updatedAt});console.log(JSON.stringify({accepted:stage,unit,next:task(s)}))}
function runAdapter(f){
 if(!f.adapter)fail("Explicit --adapter JS module required. No AI model supplied or extra costs authorized.");
 const dir=stateDir(getHome(f),f.book,f.edition||"standard"),s=load(dir),next=task(s);
 if(!next||next.stage==="source")fail("Not ready for adapter: "+JSON.stringify(next));
 const script=path.resolve(f.adapter);if(!fs.statSync(script).isFile()||!script.endsWith(".js")&&!script.endsWith(".cjs"))fail("Adapter must be local JavaScript file");
 const tmp=path.join(dir,"adapter-output-"+process.pid+".json");
 try{
  const data={task:next,privateSource:s.source?.file,privateWorkspace:dir,benchmark:benchmark(),previous:{bible:s.stages.bible?.file||null,unit:next.unitId?s.stages[next.unitId]||{}:{},revision:next.unitId?s.revisionState?.[next.unitId]||null:null}};
  const p=cp.spawnSync(process.execPath,[script],{input:JSON.stringify(data),encoding:"utf8",maxBuffer:4*1024*1024,timeout:Number(f.timeout||960000),env:{PATH:process.env.PATH,HOME:process.env.HOME,USERPROFILE:process.env.USERPROFILE,CODEX_HOME:process.env.CODEX_HOME}});
  if(p.error||p.status!==0)fail("Adapter failed. No stage promoted; inspect adapter privately.");
  let output;try{output=JSON.parse(p.stdout)}catch{fail("Adapter did not return JSON")}
  fs.writeFileSync(tmp,JSON.stringify(output),{mode:0o600,flag:"wx"});
  submit({...f,stage:next.stage,unit:next.unitId,file:tmp});
 }finally{if(fs.existsSync(tmp))fs.rmSync(tmp)}
}
function runBook(f){
 if(!f.adapter)fail("Explicit --adapter required; no model or paid API is bundled");
 const limit=f["max-tasks"]===undefined?10000:Number(f["max-tasks"]);
 if(!Number.isSafeInteger(limit)||limit<1||limit>10000)fail("max-tasks must be 1..10000");
 const dir=stateDir(getHome(f),f.book,f.edition||"standard");
 let count=0;
 while(count<limit){
  const next=task(load(dir));
  if(!next){console.log(JSON.stringify({result:"WORKFLOW_COMPLETE",acceptedTasks:count,next:null}));return}
  if(next.stage==="source")fail("Book source missing; workflow cannot interpret text");
  try{runAdapter(f)}catch(e){
   if(e.message.includes("REVISION_REWOUND"))continue;
   fail("Stopped after "+count+" accepted tasks at "+next.stage+(next.unitId?"/"+next.unitId:"")+": "+e.message)
  }
  count++;
 }
 console.log(JSON.stringify({result:"CHECKPOINT_SAVED",acceptedTasks:count,next:task(load(dir))}));
}
function feedback(f){
 const dir=stateDir(getHome(f),f.book,f.edition||"standard"),s=load(dir),v=read(path.resolve(f.file));
 if(v.book!==s.book||typeof v.unitId!=="string"||!s.units.some(u=>u.id===v.unitId)||!["positive","negative","neutral"].includes(v.polarity)||!v.observation||v.consent!==true)fail("Invalid consented feedback");
 const accepted={unitId:v.unitId,polarity:v.polarity,observation:v.observation,tags:Array.isArray(v.tags)?v.tags.filter(x=>typeof x==="string").slice(0,20):[],sourceType:"READER_REPORT",at:new Date().toISOString()};
 append(path.join(dir,"reader-feedback.json"),accepted);append(path.join(dir,"events.json"),{type:"FEEDBACK_RECEIVED",unitId:v.unitId,at:accepted.at});console.log(JSON.stringify({result:"RECORDED",unitId:v.unitId,visibility:"PRIVATE_ONLY"}))}
function projection(f){
 const dir=stateDir(getHome(f),f.book,f.edition||"standard"),s=load(dir);let ceiling=f.ceiling?key(f.ceiling):null;
 const idx=ceiling?s.units.findIndex(u=>u.id===ceiling):-1;if(ceiling&&idx<0)fail("Unknown ceiling");
 const units=s.units.slice(0,ceiling?idx+1:0).map(u=>{const qa=s.stages[u.id]?.qa?.evidence;return {unitId:u.id,editorial:s.stages[u.id]?.critique?"DRAFT_REVIEWED":"NOT_REVIEWED",temporal:qa?.temporal||"UNVERIFIED",audio:qa?.audio||"UNVERIFIED"}});
 const safe={schema:"hs-music-public-1",book:s.book,edition:s.edition,units,warning:"Contains no book text, private cues, narrative map, feedback or hidden chapters"};
 const target=path.resolve(f.output||fail("Explicit --output required"));if(inside(target,dir))fail("Public projection target should be outside private workspace");
 write(target,safe);console.log(JSON.stringify({result:"PUBLIC_PROJECTION_WRITTEN",count:units.length,output:target}))}
function main(argv){const [command,...args]=argv,f=flags(args);if(!["init","status","next","submit","run","run-book","feedback","project"].includes(command))fail("Usage: agent.cjs init|status|next|submit|run|run-book|feedback|project --book ID [--edition ID] [--root PRIVATE_PATH]");
 if(command==="init")return init(f);
 const dir=stateDir(getHome(f),f.book,f.edition||"standard"),s=load(dir);
 if(command==="status")return console.log(JSON.stringify(publicStatus(s),null,2));
 if(command==="next")return console.log(JSON.stringify(task(s),null,2));
 if(command==="submit")return submit(f);
 if(command==="run")return runAdapter(f);
 if(command==="run-book")return runBook(f);
 if(command==="feedback")return feedback(f);
 if(command==="project")return projection(f);
}
if(require.main===module){try{main(process.argv.slice(2))}catch(e){console.error("MUSIC_AGENT_ERROR: "+e.message);process.exitCode=1}}
module.exports={main,validateManifest,validateEvidence,task,publicStatus};
