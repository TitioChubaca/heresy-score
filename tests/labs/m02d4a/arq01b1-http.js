"use strict";
// Loopback-only adapter to the disposable M02D4A runner. No external URL/DSN.
const http=require("node:http"),crypto=require("node:crypto");
const lit=x=>"'"+String(x).replaceAll("'","''")+"'";
const rev=x=>typeof x==="string"&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const op=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const rowExpr="to_jsonb(r)||jsonb_build_object('revision',r.revision::text)";
const receiptExpr="response||jsonb_build_object('row',(response->'row')||jsonb_build_object('revision',response->'row'->>'revision'),'intent',intent||jsonb_build_object('expected',intent->>'expected'))";
async function create({query,registry,validateRecord,labBundle,narrative}){
 const identities=new Map(),calls=[];let drop=false,delay=0;
 function issue(role){if(!["hs_a","hs_b","hs_a_legacy"].includes(role))throw Error("role");const token=crypto.randomBytes(32).toString("hex");identities.set(token,{role,owner:role==="hs_b"?"synthetic-b":"synthetic-a"});return token}
 async function get(sql,role){const s=await query(sql,role);return s?JSON.parse(s):null}
 const receipt=(id,role)=>get("SELECT "+receiptExpr+" FROM hs_lab.receipts WHERE operation_id="+lit(id),role);
 const row=(book,n,role)=>get("SELECT "+rowExpr+" FROM hs_lab.reading_logs r WHERE book_slug="+lit(book)+" AND chapter="+n,role);
 const server=http.createServer(async(req,res)=>{
  const reply=(status,data)=>{if(!res.destroyed){res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(data))}};
  if(req.method==="GET"&&labBundle&&["/lab","/lab.js"].includes(req.url)){
   res.writeHead(200,{"content-type":req.url==="/lab"?"text/html; charset=utf-8":"text/javascript; charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'none'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"});
   return res.end(req.url==="/lab"?'<!doctype html><meta charset="utf-8"><title>ARQ lab</title><script src="/lab.js" defer></script>':labBundle)
  }
  const id=identities.get((req.headers.authorization||"").replace(/^Bearer /,""));
  if(narrative&&await narrative({req,res,id,reply,query,registry}))return;
  if(!id)return reply(401,{error:"identity"});
  if(req.method==="GET"&&req.url==="/identity")return reply(200,{readerId:id.owner});
  if(req.method!=="POST"||req.url!=="/sync")return reply(403,{error:"route"});
  try{
   let raw="";for await(const c of req){raw+=c;if(raw.length>130000)return reply(413,{error:"size"})}
   const {operation,payload:p}=JSON.parse(raw);
   if(!p||p.owner_hash!==id.owner||!registry.get(p.book_slug))return reply(403,{error:"scope"});
   if(p.chapter!==undefined&&!registry.unit(p.book_slug,p.chapter))return reply(400,{error:"unit"});
   calls.push({operation,owner:id.owner,book:p.book_slug,chapter:p.chapter,operationId:p.operationId});
   if(operation==="pushLog"){
    if(id.role==="hs_a_legacy")return reply(403,{error:"legacy"});
    if(!registry.unit(p.book_slug,p.chapter)||!op(p.operationId)||!(p.expectedRevision===null||rev(p.expectedRevision))||!["save","reopen","complete"].includes(p.action))return reply(400,{error:"intent"});
    if(p.action==="reopen"){if(JSON.stringify(p.payload)!=="{}")return reply(400,{error:"payload"})}
    else {const projected=validateRecord(p.payload);if(JSON.stringify(projected)!==JSON.stringify(p.payload))return reply(400,{error:"payload"})}
    const sql="SELECT hs_lab.apply_operation("+[lit(p.book_slug),p.chapter,p.expectedRevision===null?"NULL":p.expectedRevision,lit(p.operationId),lit(p.action),lit(JSON.stringify(p.payload))+"::jsonb"].join(",")+")->>'status'";
    const result=await query(sql,id.role);
    if(result!=="confirmed")return reply(409,{error:result});
    const confirmed=await receipt(p.operationId,id.role);
    if(drop){drop=false;req.socket.destroy();return}
    if(delay){const ms=delay;delay=0;await new Promise(r=>setTimeout(r,ms))}
    return reply(200,confirmed);
   }
   if(operation!=="pullLogs")return reply(403,{error:"operation"});
   if(p.operationId!==undefined){if(!op(p.operationId)||id.role==="hs_a_legacy")return reply(403,{error:"receipt"});const r=await receipt(p.operationId,id.role);return r&&r.row.book_slug===p.book_slug&&r.row.chapter===p.chapter?reply(200,r):reply(404,{error:"missing"})}
   if(p.chapter!==undefined){const r=await row(p.book_slug,p.chapter,id.role);return r?reply(200,{row:r}):reply(404,{error:"missing"})}
   if(p.cursor!=null||p.snapshot!=null)return reply(400,{error:"single snapshot only"});
   const rows=await get("SELECT coalesce(jsonb_agg("+rowExpr+" ORDER BY r.chapter),'[]'::jsonb) FROM hs_lab.reading_logs r WHERE book_slug="+lit(p.book_slug),id.role);
   return reply(200,{rows,snapshot:crypto.randomUUID(),next:null});
  }catch{return reply(400,{error:"invalid request"})}
 });
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
 const url="http://127.0.0.1:"+server.address().port+"/sync";
 function transport(token){return async({operation,payload,signal})=>{const r=await fetch(url,{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({operation,payload}),signal,redirect:"error"});return {status:r.status,data:await r.json()}}}
 async function authenticate(token){
  const response=await fetch(url.slice(0,-5)+"/identity",{headers:{authorization:"Bearer "+token},redirect:"error"});
  if(response.status!==200)throw Error("unauthenticated");
  return (await response.json()).readerId;
 }
 return {origin:url.slice(0,-5),issue,authenticate,revoke:token=>identities.delete(token),transport,calls,dropNext:()=>drop=true,delayNext:ms=>delay=ms,close:()=>new Promise(r=>{server.closeAllConnections();server.close(r)})};
}
module.exports={create};
