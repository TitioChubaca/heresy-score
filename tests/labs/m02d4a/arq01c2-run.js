"use strict";
const path=require("node:path"),assert=require("node:assert/strict");
module.exports=async({w,h,authority,token,tokenB,legacy,tmp})=>{
 await require("./arq01c2-legacy-audit")(w);
 const config={origin:h.origin,token,tokenB,legacy,control:authority.control,profile:path.join(tmp,"c2-browser"),standalone:path.join(tmp,"c2-standalone"),legacy3:path.join(tmp,"c2-v3")};
 await new Promise((resolve,reject)=>{
  const child=require("node:child_process").spawn("python",[path.join(__dirname,"arq01c2-browser.py")],{stdio:["pipe","inherit","inherit"],windowsHide:true});
  const timer=setTimeout(()=>{child.kill();reject(Error("C2 browser timeout"))},180000);
  child.on("error",e=>{clearTimeout(timer);reject(e)});child.on("exit",code=>{clearTimeout(timer);code===0?resolve():reject(Error("C2 browser exit "+code))});child.stdin.end(JSON.stringify(config));
 });
};
