"use strict";
// Read-only migration contract: stage exclusively in a disposable memory store.
// Existing C1 validators support only synthetic identities/playlist fixtures.
// No export from a personal profile, no actual storage activation.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const repo=path.resolve(__dirname,"../.."),lab=path.join(repo,"tests/labs/m02d4a");
const {domain}=require("./build");
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const copy=x=>JSON.parse(JSON.stringify(x));
function memory(initial={}){
 const m=new Map(Object.entries(initial));
 return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),dump:()=>Object.fromEntries(m)};
}
function world(){
 const w={crypto:crypto.webcrypto};const source=domain()+"\n"+["arq01b2-backup.js","arq01c1-profile.js","arq01c2-cutover.js"].map(n=>fs.readFileSync(path.join(lab,n),"utf8")).join("\n");
 vm.runInNewContext(source,{window:w,globalThis:w,AbortController,setTimeout,clearTimeout});
 const R=w.HSBookRegistry,B=w.HSBooks,P=w.HSPersistence;
 const validateJournal=(j,owner)=>w.HSConsolidatedSync.create({storage:memory({journal:JSON.stringify(j)}),storageKey:"journal",state:B.migrate({activeBookSlug:B.IV}),registry:R,persistence:P,commit:()=>{throw Error("no writes")},isLocalCurrent:()=>false,owner:()=>owner,protocol:2,newOperationId:()=>{throw Error("no operation")},transport:()=>{throw Error("no network")}}).inspectJournal();
 const readingBackup=w.HSArqLabBackup.create({registry:R,projectRecord:w.HSSyncRecovery.record,validateJournal});
 const contract=w.HSArqRuntime.createBackup({registry:R,readingBackup,validateJournal,books:B});
 return {w,R,B,contract};
}
function fieldDiff(a,b){
 const rows=[],visit=(a,b,p,ha=true,hb=true)=>{
  const name=p.join("/");
  if(!ha||!hb){const v=ha?a:b;if(v&&typeof v==="object"&&Object.keys(v).length){for(const k of Object.keys(v))visit(ha?v[k]:undefined,hb?v[k]:undefined,[...p,k],ha,hb)}else rows.push({field:name,kind:ha?"removed":"added"});return}
  if(a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)){
   const keys=new Set([...Object.keys(a),...Object.keys(b)]);if(!keys.size)rows.push({field:name,kind:"preserved"});
   for(const k of keys)visit(a[k],b[k],[...p,k],Object.hasOwn(a,k),Object.hasOwn(b,k));return
  }
  rows.push({field:name,kind:stable(a)===stable(b)?"preserved":"changed"});
 };
 visit(a,b,[]);return rows;
}
function preview({binding,raw,destinationEmpty=true}){
 // The binding is a trusted output of the identity contract, never a caller-supplied proof.
 if(!binding||!/^synthetic-[ab]$/.test(binding.owner)||typeof binding.readerId!=="string"||!/^[a-f0-9-]{36}$/.test(binding.readerId)||!destinationEmpty)return {ok:false,code:"scope-or-occupied",sourcePreserved:true};
 if(!Array.isArray(raw)||raw.length!==3||!raw.every(x=>typeof x==="string"))return {ok:false,code:"incomplete-source",sourcePreserved:true};
 const original=raw.slice(),owner=binding.owner,{w,contract}=world();
 const names=["arq-b2-reading-","arq-b2-journal-","arq-b3-music-"].map(k=>k+owner);
 const store=memory(Object.fromEntries(names.map((k,i)=>[k,raw[i]]))),profile=w.HSArqRuntime.profile(store,owner);
 try{
  contract.migrateLegacy(owner,profile,{approved:true});
  const result=profile.inspect().values.map(JSON.parse),src=raw.map(JSON.parse);
  const snapshot=contract.validate({version:2,owner,reading:result[0],journal:result[1],music:result[2]},owner);
  assert.equal(stable(profile.legacy()),stable(original));assert.equal(stable(raw),stable(original));
  // Preserve entire journals, including uncertain operations and operation IDs, not merely counts.
  if(stable(src[1])!==stable(snapshot.journal)||stable(src[2])!==stable(snapshot.music))return {ok:false,code:"journal-or-music-changed",sourcePreserved:true};
  const fields=fieldDiff(src[0],snapshot.reading);
  return {ok:true,code:"preview-only",readerId:binding.readerId,owner,fields,journalIdentical:true,musicIdentical:true,sourcePreserved:true,snapshot:copy(snapshot)};
 }catch{return {ok:false,code:"incompatible-review-required",sourcePreserved:stable(raw)===stable(original)&&stable(profile.legacy())===stable(original)}}
}
module.exports={world,memory,preview,fieldDiff};
