/* Public, spoiler-neutral book metadata. No reading state, source text or credentials. */
(function(root){
"use strict";
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const unitKinds=new Set(["chapter","opening","prelude","aftermath","prologue","epilogue","part","other"]);
const text=x=>typeof x==="string"&&x.trim().length>0;
const slug=x=>text(x)&&slugPattern.test(x);
const freeze=x=>{if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const fail=message=>{throw Error("Book registry: "+message)};
function createRegistry({series,books}){
 if(!Array.isArray(series)||!Array.isArray(books))fail("series and books must be arrays");
 const collections=new Map(),entries=new Map(),positions=new Set();
 for(const s of series){
  if(!s||!slug(s.id)||!text(s.title)||!slug(s.universeId)||!slug(s.defaultThemeId)||collections.has(s.id))fail("invalid or duplicate series");
  collections.set(s.id,freeze({id:s.id,title:s.title,universeId:s.universeId,defaultThemeId:s.defaultThemeId}));
 }
 for(const b of books){
  if(!b||!slug(b.slug)||entries.has(b.slug)||!text(b.title)||!text(b.author)||!collections.has(b.seriesId)||!Number.isSafeInteger(b.order)||b.order<1||!text(b.volumeLabel)||!Array.isArray(b.units)||!b.units.length)fail("invalid or duplicate book");
  const pos=b.seriesId+":"+b.order;if(positions.has(pos))fail("duplicate series position");positions.add(pos);
  const themeId=b.themeId??collections.get(b.seriesId).defaultThemeId;if(!slug(themeId))fail("invalid theme identity");
  const ids=new Set(),numbers=new Set();
  const units=b.units.map((u,i)=>{
   if(!u||u.index!==i+1||!slug(u.id)||ids.has(u.id)||!unitKinds.has(u.kind)||!text(u.label))fail("invalid unit sequence or identity");
   const hasPart=Object.hasOwn(u,"part");
   if(hasPart&&(!Number.isSafeInteger(u.part)||u.part<0||u.kind==="chapter"&&u.part===0))fail("invalid part");
   if(u.kind==="chapter"){
    const numberKey=hasPart?u.part+":"+u.chapterNumber:String(u.chapterNumber);
    if(!Number.isSafeInteger(u.chapterNumber)||u.chapterNumber<1||numbers.has(numberKey))fail("invalid or duplicate chapter number");
    numbers.add(numberKey);
   }else if(u.chapterNumber!==null)fail("non-chapter number must be null");
   ids.add(u.id);return {index:u.index,id:u.id,kind:u.kind,chapterNumber:u.chapterNumber,label:u.label,...(hasPart?{part:u.part}:{})};
  });
  entries.set(b.slug,freeze({slug:b.slug,title:b.title,author:b.author,seriesId:b.seriesId,order:b.order,volumeLabel:b.volumeLabel,themeId,unitCount:units.length,chapterCount:numbers.size,units}));
 }
 const all=freeze([...entries.values()].sort((a,b)=>a.seriesId.localeCompare(b.seriesId)||a.order-b.order));
 return Object.freeze({
  list:seriesId=>seriesId===undefined?all:freeze(all.filter(b=>b.seriesId===seriesId)),
  get:id=>entries.get(id)||null,
  series:id=>collections.get(id)||null,
  unit:(id,index)=>Number.isSafeInteger(index)&&index>=1?entries.get(id)?.units[index-1]||null:null,
  unitById:(id,unitId)=>entries.get(id)?.units.find(u=>u.id===unitId)||null,
  playlistKey:(id,index)=>Number.isSafeInteger(index)&&index>=1&&entries.get(id)?.units[index-1]?id+":"+index:null
 });
}
const chapter=(index,n,padded=true)=>({index,id:"chapter-"+n,kind:"chapter",chapterNumber:n,label:"Cap\u00edtulo "+(padded?String(n).padStart(2,"0"):n)});
const special=(index,id,label)=>({index,id,kind:id,chapterNumber:null,label});
const seriesId="horus-heresy";
const registry=createRegistry({
 series:[{id:seriesId,title:"The Horus Heresy",universeId:"warhammer-30k",defaultThemeId:"warhammer-30k"}],
 books:[
  {slug:"flight-of-the-eisenstein",title:"The Flight of the Eisenstein",author:"James Swallow",seriesId,order:4,volumeLabel:"IV",units:Array.from({length:17},(_,i)=>chapter(i+1,i+1))},
  {slug:"fulgrim",title:"Fulgrim",author:"Graham McNeill",seriesId,order:5,volumeLabel:"V",units:Array.from({length:25},(_,i)=>chapter(i+1,i+1))},
  {slug:"descent-of-angels",title:"Descent of Angels",author:"Mitchel Scanlon",seriesId,order:6,volumeLabel:"VI",units:[special(1,"prelude","Prelude"),...Array.from({length:23},(_,i)=>chapter(i+2,i+1,false)),special(25,"aftermath","Aftermath")]}
 ]
});
root.HSBookRegistry=Object.freeze({...registry,createRegistry});
})(typeof window!=="undefined"?window:globalThis);
