"use strict";
// C4 fixture gateway lives outside the distribution. Only loopback, disposable PG.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),http=require("node:http"),vm=require("node:vm"),assert=require("node:assert/strict"),{spawn}=require("node:child_process");
const builder=require("../../../tools/arq01c4/build"),identities=require("../../../tools/arq01c4/identity");
const root=path.resolve(__dirname,"../../..");
const type=n=>n.endsWith(".png")?"image/png":n.endsWith(".js")?"text/javascript; charset=utf-8":n.endsWith(".css")?"text/css; charset=utf-8":n==="app.webmanifest"?"application/manifest+json":n.endsWith(".json")?"application/json":"text/html; charset=utf-8";
module.exports=async({query,tmp,q})=>{
 const w={};vm.runInNewContext(builder.domain(),{window:w});const R=w.HSBookRegistry,V=w.HSSyncRecovery;
 const kp=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"}),jwk=kp.publicKey.export({format:"jwk"}),dir=path.join(tmp,"c4-dist");
 const manifest=builder.build(dir,jwk),repro=builder.build(path.join(tmp,"c4-repro"),jwk);assert.equal(JSON.stringify(manifest),JSON.stringify(repro));
 const registry=identities.create({prove:({subject,owner,proof})=>proof===expected.get(subject)&&bindings.get(subject)===owner});
 const expected=new Map([["readerA",crypto.randomUUID()],["readerB",crypto.randomUUID()]]),bindings=new Map([["readerA","synthetic-a"],["readerB","synthetic-b"]]);
 const a=registry.enroll("readerA","synthetic-a",expected.get("readerA")),b=registry.enroll("readerB","synthetic-b",expected.get("readerB"));
 const ownerIds=new Map([[a.owner,a.readerId],[b.owner,b.readerId]]);
 const assets=Object.fromEntries(Object.keys(manifest.versions["1"]).map(n=>[n,{type:type(n),body:n.endsWith(".png")?fs.readFileSync(path.join(dir,"shell-1",n.slice(1))):fs.readFileSync(path.join(dir,"shell-1",n.slice(1)),"utf8")}]));
 const authority=require("./arq01b2-authority").create({assets,rootPrivateKey:kp.privateKey,readerBinding:o=>ownerIds.get(o)});
 const bridge=await require("./arq01b1-http").create({query,registry:R,validateRecord:V.record,narrative:authority.handler});
 const tokens=new Map([[a.owner,bridge.issue("hs_a")],[b.owner,bridge.issue("hs_b")]]);
 const versionFile=path.join(tmp,"c4-version");fs.writeFileSync(versionFile,"1");let origin;let syncRequests=0;
 q("TRUNCATE hs_lab.receipts,hs_lab.reading_logs");
 const server=http.createServer(async(req,res)=>{
  const reply=(status,obj)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(JSON.stringify(obj))};
  try{
   const u=new URL(req.url,origin);
   if(req.method==="GET"){
    const version=u.searchParams.get("shell")||fs.readFileSync(versionFile,"utf8").trim();
    if(!["1","2"].includes(version)||[...u.searchParams.keys()].some(k=>k!=="shell")||!Object.hasOwn(manifest.versions[version],u.pathname))return reply(404,{});
    const n=u.pathname.slice(1),body=fs.readFileSync(path.join(dir,"shell-"+version,n));
    const viewHash=crypto.createHash("sha256").update(fs.readFileSync(path.join(dir,"shell-"+version,"view.js"))).digest("base64");
    res.writeHead(200,{"content-type":type(n),"cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'self' 'sha256-"+viewHash+"'; style-src 'self' 'unsafe-inline'; manifest-src 'self'; img-src 'self'; connect-src 'self'; worker-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"});return res.end(body);
   }
   if(req.method!=="POST"||u.search||!["/grant","/sync","/session/logout"].includes(u.pathname))return reply(404,{});
   if(req.headers.origin!==origin||req.headers["x-hs-protocol"]!=="2"||!String(req.headers["content-type"]).startsWith("application/json"))return reply(403,{});
   const session=String(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("hs_session="))?.slice(11),id=registry.resolve(session);
   if(!id)return reply(401,{});
   let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>130000)return reply(413,{})}
   const body=JSON.parse(raw);
   if(u.pathname==="/session/logout"){registry.logout(session);res.writeHead(200,{"content-type":"application/json","cache-control":"no-store","set-cookie":"hs_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"});return res.end("{}")}
   if(u.pathname==="/grant"&&Object.keys(body).length)return reply(400,{});
   if(u.pathname==="/sync"){
    if(req.headers["x-hs-reader"]!==id.readerId||body?.payload?.owner_hash!==id.owner||!["pushLog","pullLogs"].includes(body.operation))return reply(403,{});
    if(body.operation==="pushLog"){if(body.payload.action!=="save"||body.payload.expectedRevision!==null)return reply(403,{});syncRequests++}
   }
   const upstream=await fetch(bridge.origin+u.pathname,{method:"POST",headers:{authorization:"Bearer "+tokens.get(id.owner),"content-type":"application/json"},body:raw,redirect:"error"});
   const answer=await upstream.json();return reply(upstream.status,answer)
  }catch{if(!res.headersSent)reply(400,{});else res.end()}
 });
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});origin="http://127.0.0.1:"+server.address().port;
  const cfg={origin,profile:path.join(tmp,"c4-browser"),versionFile,sessionA:a.session,sessionB:b.session,idA:a.readerId,idB:b.readerId,ownerA:a.owner,ownerB:b.owner,manifest};
  await new Promise((resolve,reject)=>{const child=spawn("python",[path.join(__dirname,"arq01c4-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});const timer=setTimeout(()=>{child.kill();reject(Error("C4 browser timeout"))},180000);child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("C4 browser exit "+code))});child.stdin.end(JSON.stringify(cfg))});
  assert.equal(syncRequests,1);assert.equal(bridge.calls.filter(x=>x.operation==="pushLog").length,1);assert.equal(+q("SELECT count(*) FROM hs_lab.reading_logs","hs_b"),1);assert.equal(+q("SELECT count(*) FROM hs_lab.receipts","hs_b"),1);assert.equal(+q("SELECT count(*) FROM hs_lab.reading_logs","hs_a"),0);
  console.log("C4 SERVER PASS: one authorized CAS, one SQL row and receipt, other identity empty");
 }finally{await new Promise(r=>{server.closeAllConnections();server.close(r)});await bridge.close()}
};
