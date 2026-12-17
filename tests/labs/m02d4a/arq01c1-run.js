"use strict";
const path=require("node:path");
module.exports=async({h,authority,token,tokenB,tmp})=>{
 const before=h.calls.filter(x=>x.operation==="pushLog").length;
 const config={origin:h.origin,token,tokenB,control:authority.control,profile:path.join(tmp,"c1-browser"),restored:path.join(tmp,"c1-restored"),legacy:path.join(tmp,"c1-legacy"),tryStandaloneLaunch:process.env.HS_C1_TRY_LAUNCH==="1"};
 await new Promise((resolve,reject)=>{
  const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01c1-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});
  const timer=setTimeout(()=>{child.kill();reject(Error("C1 browser timeout"))},180000);
  child.on("error",e=>{clearTimeout(timer);reject(e)});
  child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("C1 browser exit "+code))});
  child.stdin.end(JSON.stringify(config));
 });
 const after=h.calls.filter(x=>x.operation==="pushLog").length;
 require("node:assert/strict").equal(after-before,3,"only original save, reopen and explicit compensation");
 console.log("ARQ01C1 SERVER PASS: no duplicate reading effects after restore");
};
