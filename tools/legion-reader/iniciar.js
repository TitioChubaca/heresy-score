"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const port="tcp:43876";
const exe=["platform-tools/adb.exe","adb.exe"].find(x=>fs.existsSync(x));
function adb(...args){
 return execFileSync(exe?path.resolve(exe):"adb",args,{encoding:"utf8",timeout:15000}).trim();
}
let serial,owned=false;
const device=(...args)=>adb("-s",serial,...args);
function cleanup(){
 if(owned)try{device("reverse","--remove",port)}catch{console.error("Confira adb reverse --list no PC.")}
}
process.on("exit",cleanup);
process.on("SIGINT",()=>process.exit());
process.on("uncaughtException",e=>{
 console.error(e.code==="ENOENT"?"ADB ausente. Extraia platform-tools na pasta do teste.":e.code==="EADDRINUSE"?"Porta ocupada. Nada alterado.":e.status!=null?"Falha no ADB. Confira o cabo e a autorizacao USB.":e.message);
 process.exit(1);
});
const rows=adb("devices").split(/\r?\n/).slice(1).filter(Boolean);
if(rows.length!==1||!/^\S+\s+device$/.test(rows[0]))throw Error("Conecte somente o A54, desbloqueie e autorize a depuracao neste PC. Depois tente novamente.");
serial=rows[0].split(/\s/)[0];
if(!/^SM-A546/.test(device("shell","getprop","ro.product.model")))throw Error("Modelo diferente do A54. Teste interrompido.");
if(device("reverse","--list").includes(port))throw Error("Porta ja mapeada. Nada alterado.");
// In the checkout the PC prepares a temporary shell only. No phone data lives here.
let app=path.join(__dirname,"app");
if(fs.existsSync(path.join(__dirname,"editorial.js"))){
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"archivum-local-"));
 process.on("exit",()=>fs.rmSync(tmp,{recursive:true,force:true}));
 app=path.join(tmp,"app");
 require("./build").build(app);
}
process.argv=[process.execPath,"serve.js",app,"43876","1"];
require("./serve").once("listening",()=>{
 device("reverse","--no-rebind",port,port);
 owned=true;
 console.log("A54 pronto. Abra no Chrome do telefone http://127.0.0.1:43876/index.html");
 console.log("Mantenha esta janela aberta. Pressione Enter para encerrar e retirar o mapeamento.");
 process.stdin.once("data",()=>process.exit());
});
