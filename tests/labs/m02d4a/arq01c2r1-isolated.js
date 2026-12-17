"use strict";
// Isolated lifecycle fixture: same actual neutral assets and authority, no SQL or credentials needed.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict"),http=require("node:http"),os=require("node:os"),{spawn}=require("node:child_process");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const src=n=>fs.readFileSync(path.join(__dirname,"../../../scripts",n+".js"),"utf8");
const modules=["book-registry","book-state","local-persistence","reading-engine","integration-contracts","sync-conflict-recovery","consolidated-sync","arq-contracts","spotify-operation-safety"];
const source=modules.map(n=>src(n)).join("\n")+"\n"+["arq01b3-policy.js","arq01b2-backup.js","arq01c1-profile.js","arq01c2-cutover.js"].map(read).join("\n");
const w={};vm.runInNewContext(source,{window:w,AbortController,setTimeout,clearTimeout});
const R=w.HSBookRegistry;
const html=n=>({type:"text/html; charset=utf-8",body:read(n)}),js=body=>({type:"text/javascript; charset=utf-8",body});
const neutral=source.replace('if(!b.rating)b.rating={value:3,max:5,unit:"Dreadnoughts",source:"reader-confirmed 2026-11-20"};','').replace('const defaults=new Map([[IV,"completed"],[V,"completed"],[VI,"not-started"]]);','const defaults=new Map();');
assert(!neutral.includes("reader-confirmed 2026-11-20"));
const assets={"/demo":html("arq01b2-demo.html"),"/demo.js":js(neutral+"\n"+read("arq01b2-client.js")),"/view":html("arq01b2-view.html"),"/view.js":js(read("arq01b2-ux-contract.js")+"\n"+read("arq01b2-theme-policy.js")+"\n"+read("arq01b2-view.js")),"/theme.css":{type:"text/css; charset=utf-8",body:read("arq01b2-theme.css")},"/manifest.json":{type:"application/json",body:JSON.stringify({name:"Heresy Score lab",books:R.list().map(b=>({id:b.slug,units:b.units.map(u=>({id:u.id,index:u.index}))}))})},"/app.webmanifest":{type:"application/manifest+json",body:JSON.stringify({id:"/demo",name:"Heresy Score - laboratorio v0.20",short_name:"Heresy Lab",start_url:"/demo",scope:"/",display:"standalone",background_color:"#0d1510",theme_color:"#17231a",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}]})},"/icon-192.png":{type:"image/png",body:fs.readFileSync(path.join(__dirname,"arq01c1-icon-192.png"))},"/icon-512.png":{type:"image/png",body:fs.readFileSync(path.join(__dirname,"arq01c1-icon-512.png"))},"/demo-sw.js":js(read("arq01b2-sw.js"))};
(async()=>{
 const authority=require("./arq01b2-authority").create({assets});
 const server=http.createServer(async(req,res)=>{const reply=(status,body)=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(body))};try{if(!await authority.handler({req,res,id:null,reply,query:()=>{throw Error("no database")},registry:R}))reply(404,{})}catch{reply(500,{})}});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"hs-r1-isolated-"));
 try{
  const result=await new Promise((resolve,reject)=>{const child=spawn("python",[path.join(__dirname,process.env.HS_R2_AB==="1"?"arq01c2r2-ab.py":process.env.HS_R2_STANDALONE==="1"?"arq01c2r2-standalone.py":process.env.HS_R1_STANDALONE==="1"?"arq01c2r1-standalone.py":"arq01c2r1-isolated.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});child.on("error",reject);child.on("exit",resolve);child.stdin.end(JSON.stringify({origin:"http://127.0.0.1:"+server.address().port,control:authority.control,tmp,attempts:Number(process.env.HS_R1_ATTEMPTS||2)}))});
  process.exitCode=result||0;
 }finally{await new Promise(r=>server.close(r));fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
