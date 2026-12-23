"use strict";
// Explicit loopback-only artifact server. No repository files, state, auth, or control HTTP routes.
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{audit}=require("./build");
const [dirArg,portArg="43874",versionArg="1"]=process.argv.slice(2);
if(!dirArg||!/^\d+$/.test(portArg)||[43871,43872,43873].includes(+portArg)||+portArg<1024||+portArg>65535)throw Error("usage: node serve.js BUILD_DIRECTORY PORT 1|2|@VERSION_FILE");
const dir=path.resolve(dirArg),manifest=audit(dir),port=+portArg;
const archive=JSON.parse(fs.readFileSync(path.join(dir,"archive.json")));
const kind=n=>n.endsWith(".png")?"image/png":n.endsWith(".js")?"text/javascript; charset=utf-8":n.endsWith(".css")?"text/css; charset=utf-8":n.endsWith(".webmanifest")?"application/manifest+json":"text/html; charset=utf-8";
const server=http.createServer((req,res)=>{
 const deny=code=>{res.writeHead(code,{"content-type":"text/plain","cache-control":"no-store"});res.end("Indisponível")};
 try{
  if(req.headers.host!=="127.0.0.1:"+port||!["GET","HEAD"].includes(req.method))return deny(403);
  const u=new URL(req.url,"http://127.0.0.1:"+port);
  if(u.origin!=="http://127.0.0.1:"+port)return deny(403);
  if(u.pathname==="/"&&!u.search){res.writeHead(302,{location:"/index.html"});return res.end()}
  const match=/^\/archive\/([a-z-]+)\/([1-9]\d?)$/.exec(u.pathname);
  if(match&&!u.search){
   if(req.headers["sec-fetch-site"]!=="same-origin")return deny(403);
   const data=require("./archive-server").project(archive,match[1],Number(match[2]));
   if(!data)return deny(404);
   res.writeHead(200,{"content-type":"application/json","cache-control":"no-store","cross-origin-resource-policy":"same-origin"});
   return res.end(JSON.stringify(data));
  }
  if(u.pathname==="/index.html"&&u.searchParams.has("state")&&(u.searchParams.has("code")||u.searchParams.has("error")))u.search="";
  const version=versionArg.startsWith("@")?fs.readFileSync(path.resolve(versionArg.slice(1)),"utf8").trim():versionArg;
  const requested=u.searchParams.get("shell")||version;
  if(!["1","2"].includes(version)||!["1","2"].includes(requested)||[...u.searchParams.keys()].some(k=>k!=="shell")||u.searchParams.getAll("shell").length>1||!Object.hasOwn(manifest.versions[requested],u.pathname))return deny(404);
  const body=fs.readFileSync(path.join(dir,"shell-"+requested,u.pathname.slice(1)));
  res.writeHead(200,{"content-type":kind(u.pathname),"cache-control":"no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://accounts.spotify.com https://api.spotify.com; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","referrer-policy":"no-referrer"});
  res.end(req.method==="HEAD"?undefined:body);
 }catch{return deny(500)}
});
module.exports=server.listen(port,"127.0.0.1",()=>console.log("Heresy Score local: http://127.0.0.1:"+port+"/index.html"));
