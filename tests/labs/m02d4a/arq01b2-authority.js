"use strict";
// ARQ01B2: same loopback server/identity as B1; synthetic grants derive from committed SQL rows.
const crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const wrap=(v,key)=>{const body=Buffer.from(JSON.stringify(v)).toString("base64url");return {body,signature:crypto.sign("sha256",Buffer.from(body),{key,dsaEncoding:"ieee-p1363"}).toString("base64url")}};
function create({assets,rootPrivateKey=null,readerBinding=null}){
 const root=rootPrivateKey??crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"}).privateKey;
 const jwk=crypto.createPublicKey(root).export({format:"jwk"});
 const signer=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"}).privateKey;
 const cert=wrap({schema:1,kind:"signer",key:crypto.createPublicKey(signer).export({format:"jwk"}),expires:Date.now()+86400000},root);
 const sign=v=>({...wrap(v,signer),cert});
 const mock=require("./arq01b3-mock-spotify").create();
 const control=crypto.randomBytes(32).toString("hex");const generations=new Map();let shell=1,editorial="e1",delay=0,leaseMs=120000,musicSeq=0;
 const routes=Object.keys(assets).filter(p=>p!=="/demo-sw.js");
 const nonce=()=>crypto.randomUUID();
 const canary=(book,n,kind)=>"SYNTH_"+kind.toUpperCase()+"_"+book+"_"+n;
 async function grants(query,registry,id){
  const raw=await query("SELECT coalesce(jsonb_agg(jsonb_build_array(r.book_slug,r.chapter,r.revision::text,r.tombstone) ORDER BY r.book_slug,r.chapter),'[]'::jsonb) FROM hs_lab.reading_logs r WHERE EXISTS(SELECT 1 FROM hs_lab.receipts s WHERE s.owner_hash=r.owner_hash AND s.response->'row'->>'book_slug'=r.book_slug AND (s.response->'row'->>'chapter')::integer=r.chapter AND s.response->'row'->>'revision'=r.revision::text)",id.role);
  const rows=JSON.parse(raw),books={};for(const b of registry.list()){const rs=rows.filter(x=>x[0]===b.slug&&!x[3]),done=new Set(rs.map(x=>x[1]));let prefix=0;while(done.has(prefix+1))prefix++;books[b.slug]={prefix,confirmed:done.size,music:prefix<b.unitCount?prefix+1:null}}
  const epoch=crypto.createHash("sha256").update(JSON.stringify([rows,generations.get(id.owner)||0,editorial])).digest("hex");
  return {books,epoch};
 }
 const viewHash=crypto.createHash("sha256").update(assets["/view.js"].body).digest("base64");
 const render=(file,v)=>Buffer.isBuffer(file.body)?file.body:file.body.replaceAll("__ROOT_JWK__",JSON.stringify(jwk)).replaceAll("__SHELL_VERSION__",v);
 const hashes=Object.fromEntries(["1","2"].map(v=>[v,Object.fromEntries(routes.map(p=>[p,crypto.createHash("sha256").update(render(assets[p],v)).digest("hex")]))]));
 const serve=(res,status,type,body)=>{res.writeHead(status,{"content-type":type,"cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'self' 'sha256-"+viewHash+"'; style-src 'self' 'unsafe-inline'; manifest-src 'self'; img-src 'self'; connect-src 'self'; worker-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"});res.end(body)};
 async function handler({req,res,id,reply,query,registry}){
  const u=new URL(req.url,"http://127.0.0.1");
  if(req.method==="GET"&&(routes.includes(u.pathname)||u.pathname==="/demo-sw.js")){
   const v=u.searchParams.get("shell")||String(shell);
   if(!["1","2"].includes(v)||[...u.searchParams.keys()].some(k=>k!=="shell")){reply(404,{});return true}
   if(u.pathname==="/demo.js"||u.pathname==="/demo-sw.js")console.log("B2 shell asset",u.pathname,v);
   const file=assets[u.pathname];if(!file){reply(404,{});return true}
   let body=render(file,v);if(u.pathname==="/demo-sw.js")body=body.replace("__SHELL_HASHES__",JSON.stringify(hashes));
   console.log("R1 ASSET",u.pathname,v,crypto.createHash("sha256").update(body).digest("hex"),req.headers["sec-fetch-dest"]||"-");
   serve(res,200,file.type,body);return true
  }
  if(u.pathname==="/test-control"){
   if(req.method!=="POST"||req.headers["x-lab-control"]!==control){reply(404,{});return true}
   try{let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>200)throw Error("size")}const d=JSON.parse(raw);
    if(d.shell===1||d.shell===2)shell=d.shell;
    if(d.revoke==="synthetic-a"||d.revoke==="synthetic-b")generations.set(d.revoke,(generations.get(d.revoke)||0)+1);
    if(d.delay===1000)delay=1000;if(d.leaseMs===3000||d.leaseMs===120000)leaseMs=d.leaseMs;
    if(d.editorial==="e2")editorial="e2";mock.configure(d);
    reply(200,{ok:true,music:mock.stats()});return true
   }catch{reply(400,{});return true}
  }
  if(!["/grant","/package","/reconcile","/mock-spotify","/mock-spotify-observe"].includes(u.pathname))return false;
  if(req.method!=="POST"||u.search){reply(404,{});return true}
  const musical=u.pathname.startsWith("/mock-spotify"),traceId=musical?++musicSeq:0,start=performance.now();
  const trace=(stage,extra={})=>{if(musical)console.log("R2 MUSIC "+JSON.stringify({traceId,route:u.pathname,stage,ms:Math.round(performance.now()-start),...extra}))};
  if(musical){trace("received");res.once("finish",()=>trace("finish",{status:res.statusCode}));res.once("close",()=>trace("close",{finished:res.writableFinished}))}
  try{
   let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>150000){reply(413,{});return true}}
   const data=JSON.parse(raw||"{}");
   if(u.pathname==="/reconcile"){
    const e=data.lease,body=JSON.parse(Buffer.from(e.body,"base64url"));
    const valid=crypto.verify("sha256",Buffer.from(e.body),{key:crypto.createPublicKey(signer),dsaEncoding:"ieee-p1363"},Buffer.from(e.signature,"base64url"));
    const role=body.readerId==="synthetic-a"?"hs_a":body.readerId==="synthetic-b"?"hs_b":null;
    if(!valid||!role||body.kind!=="lease"||body.expires<=Date.now()||body.editorial!==editorial){reply(401,{});return true}
    const g=await grants(query,registry,{role,owner:body.readerId});reply(g.epoch===body.epoch?200:403,{});return true
   }
   if(!id||id.role==="hs_a_legacy"){reply(401,{});return true}
   trace("grant-start");const g=await grants(query,registry,id),now=Date.now();trace("grant-end");
   if(u.pathname==="/mock-spotify"||u.pathname==="/mock-spotify-observe"){
    const p=data.payload,operation=data.operation;
    trace("operation",{operation});const authorized=async()=>{trace("authorization-start");const current=await grants(query,registry,id),b=current.books[p?.book];trace("authorization-end");return !!b&&(p.unit<=b.prefix||p.unit===b.music)};
    if(!await authorized()){reply(403,{});return true}
    trace("mock-start",mock.stats());const r=u.pathname==="/mock-spotify"?await mock.execute({id,operation,p,registry,authorized}):mock.observe({id,operation,p,registry});trace("mock-end",{status:r.status,drop:!!r.drop,...mock.stats()});
    if(r.drop){req.socket.destroy();return true}reply(r.status,r.data);return true
   }
   if(u.pathname==="/grant"){const binding=readerBinding?readerBinding(id.owner):null;if(readerBinding&&!binding){reply(403,{});return true}reply(200,sign({schema:1,kind:"lease",readerId:id.owner,...(binding?{stableReaderId:binding}:{}),editorial,epoch:g.epoch,books:g.books,issued:now,expires:now+leaseMs}));return true}
   const {book,index,kind,epoch}=data,unit=registry.unit(book,index),b=g.books[book];
   if(!unit||!b||epoch!==g.epoch||!["music","narrative","image"].includes(kind)||(kind==="music"?!(index<=b.prefix||index===b.music):index>b.prefix)){reply(403,{});return true}
   const wait=delay;delay=0;if(wait)await new Promise(r=>setTimeout(r,wait));
   const current=await grants(query,registry,id);if(current.epoch!==g.epoch){reply(403,{});return true}
   reply(200,sign({schema:1,readerId:id.owner,editorial,epoch:g.epoch,book,index,unitId:unit.id,kind,issued:now,expires:now+leaseMs,payload:{label:canary(book,index,kind)}}));return true
  }catch{trace("handler-error");reply(400,{});return true}
 }
 return {handler,control,configure:v=>shell=v,revoke:owner=>generations.set(owner,(generations.get(owner)||0)+1),delayNext:ms=>delay=ms,advanceEditorial:()=>editorial="e2",canary};
}
module.exports={create};
