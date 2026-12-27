"use strict";
// PC-only extraction. No legacy scripts, future books, external URLs or atlas in the PWA.
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function extract(read,repo){
 const context={window:{HS_DESCENT_DATA:{slug:"descent-of-angels",people:[],archive:[]}}};
 for(const file of ["eisenstein-compendium","fulgrim-score","visual-registry"])
  vm.runInNewContext(read("data/"+file+".js"),context);
 const v=context.window.HS_FULGRIM_DATA;
 const dramatis=read("scripts/dramatis-personae-v2.js");
 const group=dramatis.slice(dramatis.indexOf("function affiliation("),dramatis.indexOf("function allowed("));
 const bonds=dramatis.slice(dramatis.indexOf("const knownBookVRelations="),dramatis.indexOf("const dialog="));
 const {affiliation,relations}=vm.runInNewContext(group+bonds+";({affiliation,relations:knownBookVRelations})");

 function historical(people,records){
  return [...people.map(p=>({name:p.name,role:p.role,group:people===v.people?affiliation(p):p.role.split("//").pop().trim(),kind:"Pessoa",unlock:p.unlock,
   facts:p.facts.filter(f=>Number.isInteger(f.ch)).map(f=>({ch:f.ch,text:f.text}))})),
   ...records.map(p=>({name:p.name,role:p.kindLabel,group:p.kindLabel,kind:"Arquivo",unlock:p.unlock,facts:[]}))]
 }
 const atlas=file=>fs.readFileSync(path.join(repo,"assets/visuals",file)).toString("base64");
 const vi=context.window.HSReaderVisuals.known("descent-of-angels",25);
 // Only the project's original offline reconstructions. Never send source
 // pages, external art, private references or unreleased portrait sheets.
 const paintings=Object.create(null);
 for(const item of JSON.parse(read("data/fulgrim-visual-audit.json")).items){
  if(!/^\.\/assets\/ui\/portraits\/fulgrim\/[a-z-]+\.webp$/.test(item.selectedFallback)||
     !Number.isInteger(item.unlockedAtChapter)||item.unlockedAtChapter<1)continue;
  paintings[item.name]={from:item.unlockedAtChapter,
   webp:fs.readFileSync(path.join(repo,item.selectedFallback)).toString("base64")};
 }
 return {paintings,relations,calibanRelations:context.window.HS_DESCENT_DATA.relations,books:{
  "flight-of-the-eisenstein":historical(context.people,context.archiveRecords),
  fulgrim:historical(v.people,v.archive),
  "descent-of-angels":vi.map(p=>({
   name:p.name,role:p.role,group:p.group,kind:p.kind==="character"?"Pessoa":"Arquivo",
   unlock:p.unlock,facts:[{ch:p.unlock,text:p.summary}],
   tile:p.art?.quadrant|| (p.art?"p"+(4*p.art.row+p.art.column):null)
  }))
 },portraits:atlas("caliban-characters-v0190.webp"),places:atlas("caliban-first-archive.webp")};
}
function project(data,book,prefix){
 if(!Object.hasOwn(data.books,book)||!Number.isInteger(prefix)||prefix<1||prefix>(book==="flight-of-the-eisenstein"?17:25))return null;
 const cards=data.books[book].filter(p=>Number.isInteger(p.unlock)&&p.unlock>=1&&p.unlock<=prefix)
  .map(p=>({...p,facts:p.facts.filter(f=>f.ch>0&&f.ch<=prefix)}));
 if(book==="fulgrim")for(const card of cards){
  const art=data.paintings[card.name];
  if(card.kind==="Pessoa"&&art&&art.from<=prefix)card.painting=art.webp;
 }
 if(book==="fulgrim"||book==="descent-of-angels"){
  const names=new Set(cards.filter(p=>p.kind==="Pessoa").map(p=>p.name));
  for(const rel of book==="fulgrim"?data.relations:data.calibanRelations){
   if(rel.unlock>prefix||!names.has(rel.a)||!names.has(rel.b))continue;
   for(const p of cards)if(p.name===rel.a||p.name===rel.b)
    p.facts.push({ch:rel.unlock,text:rel.label+" · "+(p.name===rel.a?rel.b:rel.a)});
  }
 }
 const art=book==="descent-of-angels"&&prefix>=4;
 return {book,prefix,cards,portraits:art?data.portraits:null,places:art?data.places:null};
}
module.exports={extract,project};
