"use strict";
// Creates and destroys its OWN PostgreSQL cluster. No external DB connection accepted.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),net=require("node:net"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{spawn,spawnSync}=require("node:child_process");
const bin=process.env.HS_PG_BIN;
if(!bin){console.error("BLOCKED: specify an existing PostgreSQL binary directory via HS_PG_BIN");process.exit(2)}
const exe=n=>path.join(bin,n+(process.platform==="win32"?".exe":""));
for(const n of ["postgres","initdb","pg_ctl","psql"])assert(fs.existsSync(exe(n)),"Missing binary: "+n);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-pg-lab-")),data=path.join(tmp,"data"),pwfile=path.join(tmp,"password"),password=crypto.randomBytes(24).toString("hex");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k)));
fs.writeFileSync(pwfile,password+"\n",{mode:0o600});
let port,started=false,attempted=false,passed=0;
const children=new Set();
function run(n,args,extra={}){
 const r=spawnSync(exe(n),args,{env,encoding:"utf8",windowsHide:true,timeout:30000,...extra});
 if(r.error||r.status!==0)throw Error(n+" failed: "+(r.error?.message||r.stderr||r.stdout));
 return (r.stdout||"").trim();
}
function args(sql,app="hs-test"){return ["-X","-w","-v","ON_ERROR_STOP=1","-qAt","-h","127.0.0.1","-p",String(port),"-U","hs_lab_admin","-d","postgres","-c","SET application_name='"+app+"'; "+sql]}
const pgEnv=()=>({...env,PGPASSWORD:password,PGCONNECT_TIMEOUT:"4",PGOPTIONS:"-c statement_timeout=12000"});
function q(sql,role){return run("psql",args((role?"SET SESSION AUTHORIZATION "+role+"; ":"")+sql),{env:pgEnv()})}
function denied(sql,role){const r=spawnSync(exe("psql"),args("SET SESSION AUTHORIZATION "+role+"; "+sql),{env:pgEnv(),encoding:"utf8",windowsHide:true,timeout:15000});assert.notEqual(r.status,0);assert.match(r.stderr,/permission denied|identity required/)}
function asyncQ(sql,role,app){const child=spawn(exe("psql"),args("SET SESSION AUTHORIZATION "+role+"; "+sql,app),{env:pgEnv(),windowsHide:true});children.add(child);let out="",err="";child.stdout.on("data",x=>out+=x);child.stderr.on("data",x=>err+=x);return new Promise((resolve,reject)=>{child.on("error",reject);child.on("close",code=>{children.delete(child);code===0?resolve(out.trim()):reject(Error(err||"psql "+code))})})}
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const call=(n,rev,op,action="save",payload={minutes:5,notes:"synthetic"},book="descent-of-angels")=>"SELECT hs_lab.apply_operation("+[lit(book),n,rev===null?"NULL":rev,lit(op),lit(action),lit(JSON.stringify(payload))+"::jsonb"].join(",")+");";
const apply=(n,rev,op,action,payload,role="hs_a",book)=>JSON.parse(q(call(n,rev,op,action,payload,book),role));
const lastJson=s=>JSON.parse(s.split(/\r?\n/).filter(x=>x.startsWith("{")).at(-1));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<40;i++){if(fn())return;await sleep(75)}throw Error("Expected lock wait was not observed")}
function pass(name){passed++;console.log("PASS "+name)}
async function main(){
 port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on("error",reject);s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 console.log(run("postgres",["--version"]));
 run("initdb",["-D",data,"-U","hs_lab_admin","--auth=scram-sha-256","--pwfile="+pwfile,"--encoding=UTF8","--locale=C","--no-instructions"]);
 fs.unlinkSync(pwfile);
 attempted=true;
 try{run("pg_ctl",["-D",data,"-l",path.join(tmp,"postgres.log"),"-o","-c unix_socket_directories= -h 127.0.0.1 -p "+port,"-w","-t","20","start"],{stdio:"ignore",timeout:30000})}catch(e){try{console.error(fs.readFileSync(path.join(tmp,"postgres.log"),"utf8").slice(-5000))}catch{}throw e}
 started=true;
 assert.equal(q("SELECT current_user"),"hs_lab_admin");assert.equal(q("SHOW data_directory").replaceAll("\\","/").toLowerCase(),data.replaceAll("\\","/").toLowerCase());
 run("psql",["-X","-w","-v","ON_ERROR_STOP=1","-q","-h","127.0.0.1","-p",String(port),"-U","hs_lab_admin","-d","postgres","-f",path.join(__dirname,"labs","m02d4a","contract.sql")],{env:pgEnv()});
 const first=apply(1,null,"create");assert.equal(first.row.revision,1);assert.equal(apply(1,null,"other-create").status,"conflict");assert.deepEqual(apply(1,null,"create"),first);assert.equal(apply(1,null,"create","save",{minutes:99}).status,"operation-id-conflict");pass("create only if absent, exact receipt replay, altered operation ID rejected");
 // Observe real blocking, not merely two sequential calls.
 const a=asyncQ("BEGIN; "+call(1,1,"device-a","save",{minutes:8,notes:"winner"})+" SELECT pg_sleep(3); COMMIT;","hs_a","hs-a-holds");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-a-holds' AND wait_event='PgSleep'")==="1");
 const b=asyncQ(call(1,1,"device-b","save",{minutes:9,notes:"loser"}),"hs_a","hs-b-waits");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-b-waits' AND wait_event_type='Lock'")==="1");
 const [ar,br]=await Promise.all([a,b]);assert.equal(lastJson(ar).row.revision,2);assert.equal(lastJson(br).status,"conflict");assert.equal(q("SELECT payload->>'notes' FROM hs_lab.reading_logs WHERE chapter=1","hs_a"),"winner");pass("two live sessions, observed row lock wait, one CAS winner");
 // Same operation ID simultaneously, across sessions.
 const c=asyncQ("BEGIN; "+call(2,null,"same-op")+" SELECT pg_sleep(3); COMMIT;","hs_a","hs-c-holds");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-c-holds' AND wait_event='PgSleep'")==="1");
 const d=asyncQ(call(2,null,"same-op"),"hs_a","hs-d-waits");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-d-waits' AND wait_event_type='Lock'")==="1");
 const [cr,dr]=await Promise.all([c,d]);assert.deepEqual(lastJson(cr),lastJson(dr));assert.equal(q("SELECT count(*) FROM hs_lab.receipts WHERE operation_id='same-op'","hs_a"),"1");pass("concurrent duplicate operation serialized, identical receipt");
 // Legacy writer deliberately races with a current transaction.
 const e=asyncQ("BEGIN; "+call(1,2,"modern","save",{minutes:10})+" SELECT pg_sleep(2); COMMIT;","hs_a","hs-modern");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-modern' AND wait_event='PgSleep'")==="1");
 denied("INSERT INTO hs_lab.reading_logs VALUES('synthetic-a','descent-of-angels',1,1,false,'{}') ON CONFLICT(owner_hash,book_slug,chapter) DO UPDATE SET payload=excluded.payload","hs_a_legacy");
 denied(call(1,2,"legacy"),"hs_a_legacy");await e;assert.equal(q("SELECT revision FROM hs_lab.reading_logs WHERE chapter=1","hs_a_legacy"),"3");pass("legacy read allowed; concurrent legacy upsert and RPC denied");
 denied("UPDATE hs_lab.reading_logs SET revision=999","hs_a");denied("DELETE FROM hs_lab.reading_logs","hs_a");denied("INSERT INTO hs_lab.receipts VALUES('synthetic-a','forged','{}','{}')","hs_a");pass("direct modern update/delete and forged receipt denied");
 const old=apply(1,3,"reopen","reopen",{});assert(old.row.tombstone);assert.equal(old.row.payload.minutes,10);assert.equal(old.row.revision,4);assert.equal(apply(1,3,"stale-save").status,"conflict");assert.equal(apply(1,4,"save-tombstone").status,"conflict");const finished=apply(1,4,"complete","complete",{minutes:12});assert.equal(finished.row.revision,5);assert.equal(finished.row.tombstone,false);pass("versioned reopen preserves record, stale resurrection rejected, explicit completion");
 q("BEGIN; "+call(3,null,"rollback")+" ROLLBACK;","hs_a");assert.equal(q("SELECT count(*) FROM hs_lab.reading_logs WHERE chapter=3","hs_a"),"0");assert.equal(q("SELECT count(*) FROM hs_lab.receipts WHERE operation_id='rollback'","hs_a"),"0");pass("rollback removes both record and receipt");
 // Force failure inside receipt write after row update, proving all-or-nothing.
 q("ALTER TABLE hs_lab.receipts ADD CONSTRAINT lab_reject_receipt CHECK(operation_id<>'fail-receipt')");
 const failed=spawnSync(exe("psql"),args("SET SESSION AUTHORIZATION hs_a; "+call(1,5,"fail-receipt")),{env:pgEnv(),encoding:"utf8",windowsHide:true});assert.notEqual(failed.status,0);assert.match(failed.stderr,/lab_reject_receipt/);assert.equal(q("SELECT revision FROM hs_lab.reading_logs WHERE chapter=1","hs_a"),"5");assert.equal(q("SELECT count(*) FROM hs_lab.receipts WHERE operation_id='fail-receipt'","hs_a"),"0");pass("receipt insertion failure rolls back the row update");
 // Discard success response to model response lost AFTER commit; independent connection reads receipt.
 q(call(3,null,"lost-response"),"hs_a");const received=JSON.parse(q("SELECT response FROM hs_lab.receipts WHERE operation_id='lost-response'","hs_a"));assert.deepEqual(apply(3,null,"lost-response"),received);assert.equal(received.row.revision,1);assert.equal(q("SELECT count(*) FROM hs_lab.reading_logs WHERE chapter=3","hs_a"),"1");pass("lost response after commit recovered by durable receipt without duplicate");
 const other=apply(1,null,"create","save",{minutes:77},"hs_b");assert.equal(other.row.owner_hash,"synthetic-b");assert.equal(q("SELECT count(*) FROM hs_lab.reading_logs WHERE owner_hash='synthetic-a'","hs_b"),"0");assert.equal(q("SELECT count(*) FROM hs_lab.receipts WHERE owner_hash='synthetic-a'","hs_b"),"0");assert.equal(q("SELECT count(*) FROM hs_lab.reading_logs","hs_no_identity"),"0");denied(call(1,null,"no-id"),"hs_no_identity");pass("RLS in disposable model isolates readers/receipts; missing identity denied");
 // Real repeatable-read snapshot: second page cannot see concurrent commits.
 const snapshot=asyncQ("BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT count(*) FROM hs_lab.reading_logs; SELECT pg_sleep(3); SELECT count(*) FROM hs_lab.reading_logs; COMMIT;","hs_a","hs-snapshot");
 await until(()=>q("SELECT count(*) FROM pg_stat_activity WHERE application_name='hs-snapshot' AND wait_event='PgSleep'")==="1");
 apply(4,null,"new-page");const counts=(await snapshot).split(/\r?\n/).filter(x=>/^\d+$/.test(x));assert.equal(counts.length,2);assert.equal(counts[0],counts[1]);assert.equal(+q("SELECT count(*) FROM hs_lab.reading_logs","hs_a"),+counts[0]+1);pass("repeatable-read snapshot remains stable despite concurrent insert");
 const valid=apply(25,null,"aftermath","save",{minutes:5},"hs_a");assert.equal(valid.row.chapter,25);const bad=spawnSync(exe("psql"),args("SET SESSION AUTHORIZATION hs_a; "+call(26,null,"invalid")),{env:pgEnv(),encoding:"utf8",windowsHide:true});assert.notEqual(bad.status,0);assert.match(bad.stderr,/invalid operation/);const book=apply(1,null,"other-book","save",{minutes:3},"hs_a","fulgrim");assert.equal(book.row.book_slug,"fulgrim");pass("unit bounds and book isolation preserve existing identity");
 if(process.env.HS_ARCHIVUM_SANDBOX==="1")await require("../tools/legion-reader/sync-sandbox")({query:(sql,role)=>asyncQ(sql,role,"archivum-loopback")});
 console.log("M02D4A POSTGRES PASS "+passed+"/12"); if(process.env.HS_ARQ01B1==="1") await require("./labs/m02d4a/arq01b1-integration")({query:(sql,role)=>asyncQ(sql,role,"arq-http"),tmp,q}); if(process.env.HS_ARQ01B2==="1") await require("./labs/m02d4a/arq01b2-run")({query:(sql,role)=>asyncQ(sql,role,"arq-b2"),tmp,q}); if(process.env.HS_ARQ01C4==="1") await require("./labs/m02d4a/arq01c4-run")({query:(sql,role)=>asyncQ(sql,role,"arq-c4"),tmp,q});
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{
 for(const child of children)child.kill();
 if(attempted){try{run("pg_ctl",["-D",data,"-m","fast","-w","-t","15","stop"],{stdio:"ignore"});started=false}catch(e){if(started||fs.existsSync(path.join(data,"postmaster.pid"))){console.error("Cleanup blocked: "+tmp);process.exitCode=1;return}}}
 try{fs.rmSync(tmp,{recursive:true,force:true});console.log("Disposable cluster removed")}catch{console.error("Temporary cluster remains: "+tmp);process.exitCode=1}
});
