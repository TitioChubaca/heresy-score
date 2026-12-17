"use strict";
// Explicit distribution allowlist. Source transformations fail if the C3 anchors drift.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm"),assert=require("node:assert/strict");
const repo=path.resolve(__dirname,"../.."),lab="tests/labs/m02d4a/";
const read=p=>fs.readFileSync(path.join(repo,p),"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
function replace(s,a,b){assert.equal(s.split(a).length,2,"source anchor drift: "+a.slice(0,70));return s.replace(a,b)}
function between(s,a,b,value=""){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,"source slice drift: "+a);return s.slice(0,i)+value+s.slice(j)}
const modules=["book-registry","book-state","local-persistence","reading-engine","integration-contracts","sync-conflict-recovery","consolidated-sync","arq-contracts"];
function domain(){
 let sources=modules.map(n=>read("scripts/"+n+".js"));
 sources[1]=replace(sources[1],'const defaults=new Map([[IV,"completed"],[V,"completed"],[VI,"not-started"]]);','const defaults=new Map();');
 sources[1]=replace(sources[1],'if(!b.rating)b.rating={value:3,max:5,unit:"Dreadnoughts",source:"reader-confirmed 2026-11-20"};','');
 return sources.join("\n");
}
function runtime(jwk,v){
 let w=read(lab+"arq01b3-policy.js");
 w=between(w,"function migrateV1(","root.HSArqLabPolicy=");
 w=replace(w,"{createWriter,migrateV1}","{createWriter}");
 w=replace(w,'["start","pause","resume","finish","reopen","cancel","switchBook","log"]','["start","pause","resume","finish","switchBook"]');
 w=replace(w,"const now=scope?Date.now():null;","const now=Date.now();");
 w=between(w,'    else if(command==="log")','    else if(command==="start")');
 w=between(w,'    else if(command==="reopen")','    else if(command==="pause")');
 w=between(w,'    else if(command==="cancel")','   });');
 for(const n of [1000000,1060000,1120000,1300000])w=replace(w,"now??"+n,"now");
 w=replace(w,"run:(command,...args)=>run(null,command,...args),","");
 w=w.replace("ARQ01B3: laboratory policy.","Scoped reading policy.").replaceAll("HSArqLabPolicy","HSReadingPolicy");
 let p=read(lab+"arq01c1-profile.js");
 p=between(p,"function musicJournal(","root.HSArqRuntime=");
 p=replace(p,"{profile,createBackup,musicJournal,emptyJournal,emptyMusic}","{profile}");
 p=replace(p,'if(!/^synthetic-[ab]$/.test(owner))throw Error("synthetic profile only");','if(typeof owner!=="string"||! /^[A-Za-z0-9_-]{1,128}$/.test(owner))throw Error("invalid owner");');
 p=p.replace("per synthetic reader","per bound reader");
 let g=read(lab+"arq01c2-cutover.js");
 g=between(g,"const stable=","function gate(");
 g=replace(g,'["start","pause","resume","finish","cancel","reopen","switchBook","log"]','["start","pause","resume","finish","switchBook"]');
 g=replace(g,'["push","verify","pull"]','["push","verify"]');
 g=replace(g,"{preview,stageRecovery,gate}","{gate}");
 let c=read(lab+"arq01b2-client.js");
 c=between(c,"let commit=null;","setInterval(()=>");
 c=between(c,"async function resource(","function snapshot(");
 c=between(c,"const matches=","function snapshot(");
 c=between(c,"const request=async","const allows=",read("tools/arq01c4/session.js")+"\n");
 c=replace(c,"let connectAttempt=0,","let stableReader=null,");
 c=replace(c,"connectAttempt++;","");
 c=c.replaceAll("token=null","onlineSession=false").replaceAll("token&&!offline","onlineSession&&!offline").replaceAll('token?"online"','onlineSession?"online"');
 c=replace(c,"reader=null;state=null;","reader=null;stableReader=null;state=null;");
 c=c.replace(",music=null","").replaceAll("music=null;","");
 c=replace(c,",boundToken=token",",boundStable=stableReader");
 c=replace(c,'headers:{authorization:"Bearer "+boundToken,"content-type":"application/json"}','credentials:"same-origin",headers:{"content-type":"application/json","x-hs-protocol":"2","x-hs-reader":boundStable}');
 c=between(c," music=Object.freeze("," return commit;");
 c=replace(c,"function render(){","function render(){$(\"open\").disabled=!state;");
 c=c.replaceAll("Leitor sintético conectado","Leitor conectado").replaceAll("Heresy Score · laboratório","Heresy Score").replaceAll("HSArqLabPolicy","HSReadingPolicy");
 c=replace(c,'v.readerId===expected','v.readerId===expected&&typeof v.stableReaderId==="string"&&/^[a-f0-9-]{36}$/.test(v.stableReaderId)');
 c=replace(c,'["e1","e2"].includes(v.editorial)','typeof v.editorial==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.editorial)');
 c=c.replaceAll("/* ARQ01B2 laboratory only; no runtime wiring. */","/* Controlled distribution runtime. */").replaceAll("All fixture transitions","All scoped transitions");
 c=replace(c,"boot();",`async function boot(){
  try{
   if(!("serviceWorker"in navigator))throw Error("worker required");
   await navigator.serviceWorker.register("/demo-sw.js");
   await navigator.serviceWorker.ready;
   if(!navigator.serviceWorker.controller){await new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",resolve,{once:true}))}
   if(navigator.serviceWorker.controller?.state!=="activated")await new Promise(resolve=>navigator.serviceWorker.controller.addEventListener("statechange",function done(){if(this.state==="activated"){this.removeEventListener("statechange",done);resolve()} }));
   await establish();
  }catch{invalidate()}
  render();
 }
 $("session").onclick=()=>void establish().catch(()=>invalidate());
 $("logout").onclick=async()=>{localStorage.removeItem(KEY);channel.postMessage("logout");invalidate();try{await request("/session/logout",{})}catch{}};
 boot();`);
 c=replace(c,"__ROOT_JWK__",JSON.stringify(jwk));c=replace(c,"__SHELL_VERSION__",v);
 return '(()=>{"use strict";const window=Object.assign(Object.create(null),{crypto});\n'+domain()+"\n"+w+"\n"+p+"\n"+g+"\nconst {HSBookRegistry,HSBooks,HSPersistence,HSReadingEngine,HSArqContracts,HSArqRuntime,HSReadingPolicy,HSArqCutover,HSConsolidatedSync}=window;\n"+c+"\n})();\n";
}
function build(out,jwk){
 assert(jwk&&Object.keys(jwk).sort().join(",")==="crv,kty,x,y"&&jwk.kty==="EC"&&jwk.crv==="P-256");
 crypto.createPublicKey({key:jwk,format:"jwk"}); // rejects malformed point
 assert(!fs.existsSync(out),"output must not exist");fs.mkdirSync(out,{recursive:true});
 const r={};vm.runInNewContext(read("scripts/book-registry.js"),{window:r});const R=r.HSBookRegistry;
 const units=R.list().flatMap(b=>b.units.map(u=>({book:b.slug,id:u.id,index:u.index,playlistKey:R.playlistKey(b.slug,u.index)})));
 assert.equal(units.length,67);assert.equal(new Set(units.map(u=>u.playlistKey)).size,67);
 const sourceFiles=[...modules.map(n=>"scripts/"+n+".js"),"tools/arq01c4/build.js","tools/arq01c4/session.js",...["arq01b3-policy.js","arq01c1-profile.js","arq01c2-cutover.js","arq01b2-client.js","arq01b2-demo.html","arq01b2-view.html","arq01b2-view.js","arq01b2-ux-contract.js","arq01b2-theme-policy.js","arq01b2-theme.css","arq01b2-sw.js","arq01c1-icon-192.png","arq01c1-icon-512.png"].map(n=>lab+n)];
 const result={schema:1,rootTrustPublicJwk:jwk,sourceHashes:Object.fromEntries(sourceFiles.map(n=>[n,sha(fs.readFileSync(path.join(repo,n)))])),units,versions:{}},assets={};
 for(const v of ["1","2"]){
  const html=read(lab+"arq01b2-demo.html").replace("ARQ01C1","Distribuição controlada").replace("__SHELL_VERSION__",v).replace("Ambiente sintético · nenhum serviço real","Sessão de distribuição controlada").replace("Abrir Home experimental","Abrir Biblioteca").replace("</main>",'<button id="session">Verificar sessão</button><button id="logout">Sair localmente</button></main>').replace("Heresy Score · laboratório","Heresy Score");
  const view=read(lab+"arq01b2-view.js").replace("ARQ01C3 — FLUXO SINTÉTICO","LEITURA").replace("Exercício de leitura fictício. Nenhum texto do livro ou curadoria é apresentado.","Registre sua leitura. Conteúdo editorial não está incluído.").replace("ARQ01C3 — LABORATÓRIO FUNCIONAL","BIBLIOTECA").replace("ARQ01B2 — SOMENTE LEITURA","SOMENTE LEITURA");
  const a={"demo":html,"demo.js":runtime(jwk,v),"view":read(lab+"arq01b2-view.html"),"view.js":read(lab+"arq01b2-ux-contract.js")+"\n"+read(lab+"arq01b2-theme-policy.js")+"\n"+view,"theme.css":read(lab+"arq01b2-theme.css"),"manifest.json":JSON.stringify({name:"Heresy Score",books:R.list().map(b=>({id:b.slug,units:b.units.map(u=>({id:u.id,index:u.index}))}))}),"app.webmanifest":JSON.stringify({id:"/demo",name:"Heresy Score",short_name:"Heresy Score",start_url:"/demo",scope:"/",display:"standalone",background_color:"#0d1510",theme_color:"#17231a",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}]})};
  for(const n of [192,512])a["icon-"+n+".png"]=fs.readFileSync(path.join(repo,lab+"arq01c1-icon-"+n+".png"));
  assets[v]=a;result.versions[v]=Object.fromEntries(Object.entries(a).map(([n,b])=>["/"+n,sha(b)]));
 }
 const cacheHashes=JSON.stringify(result.versions);
 for(const v of ["1","2"]){
  const dir=path.join(out,"shell-"+v);fs.mkdirSync(dir);
  const a=assets[v];a["demo-sw.js"]=read(lab+"arq01b2-sw.js").replace("__SHELL_VERSION__",v).replace("__SHELL_HASHES__",cacheHashes);
  for(const [n,b] of Object.entries(a)){fs.writeFileSync(path.join(dir,n),b);if(n.endsWith(".js"))new vm.Script(b.toString());}
  result.versions[v]["/demo-sw.js"]=sha(a["demo-sw.js"]);
 }
 fs.writeFileSync(path.join(out,"audit-manifest.json"),JSON.stringify(result,null,2)+"\n");
 audit(out);return result;
}
function audit(out){
 const manifest=JSON.parse(fs.readFileSync(path.join(out,"audit-manifest.json")));
 assert.equal(manifest.units.length,67);
 const allow=["app.webmanifest","demo","demo-sw.js","demo.js","icon-192.png","icon-512.png","manifest.json","theme.css","view","view.js"].sort();
 // Nine cached assets + one separate SW. Only public trust key, no fixture input.
 for(const v of ["1","2"]){
  const dir=path.join(out,"shell-"+v);assert.deepEqual(fs.readdirSync(dir).sort(),allow);
  for(const n of allow){
   const b=fs.readFileSync(path.join(dir,n));assert.equal(sha(b),manifest.versions[v]["/"+n]);
   if(n.endsWith(".png")){
    assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");const size=Number(n.match(/\d+/)[0]);assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);
    for(let i=8;i<b.length;){const len=b.readUInt32BE(i),t=b.toString("ascii",i+4,i+8);assert(["IHDR","IDAT","IEND"].includes(t),"PNG metadata "+t);i+=len+12}
   }else{
    const s=b.toString("utf8");assert(!/window\.arq|testConnect|\/test-control|\/c3-|\/mock-spotify|synthetic-[ab]|MockPlaylist|MockDevice|MockA|MockB|reader-confirmed|SYNTH_(?:NARRATIVE|MUSIC|IMAGE)|reading-recovery\.js|scene-transition-markers\.js|__ROOT_JWK__|__SHELL_VERSION__|__SHELL_HASHES__|https?:\/\//.test(s),"forbidden distribution marker "+n);
   }
  }
 }
 assert.deepEqual(fs.readdirSync(out).sort(),["audit-manifest.json","shell-1","shell-2"]);
 console.log("C4 AUDIT PASS: 67 units; 2 x (9 cached assets + SW); hashes, exact allowlist, neutral PNG metadata, forbidden markers absent");
 return manifest;
}
module.exports={build,audit,domain};
if(require.main===module){const [out,key]=process.argv.slice(2);if(!out||!key)throw Error("usage: node build.js NEW_DIRECTORY PUBLIC_JWK_JSON");build(path.resolve(out),JSON.parse(fs.readFileSync(key,"utf8")))}
