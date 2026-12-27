/* Opt-in extension for the isolated local candidate. Historical registry is unchanged. */
(function(root){
"use strict";
const base=root.HSBookRegistry,series=base.series("horus-heresy"),units=[
 {index:1,id:"opening",part:0,kind:"opening",chapterNumber:null,label:"Abertura"},
 ...[1,2].flatMap(part=>Array.from({length:part===1?13:12},(_,i)=>({
  index:(part===1?2:15)+i,id:"p"+part+"-ch"+String(i+1).padStart(2,"0"),
  part,kind:"chapter",chapterNumber:i+1,label:"Parte "+(part===1?"I":"II")+" · Capítulo "+String(i+1).padStart(2,"0")
 }))),
 {index:27,id:"epilogue",part:2,kind:"epilogue",chapterNumber:null,label:"Epílogo"}
];
const registry=base.createRegistry({series:[series],books:[...base.list(),{
 slug:"legion",title:"Legion",author:"Dan Abnett",seriesId:series.id,order:7,volumeLabel:"VII",units
}]});
// Frozen layout of the first Archivum exports. Never derive it from today's order.
const oldIds=["opening",...[1,2].flatMap(p=>Array.from({length:12},(_,i)=>
 "p"+p+"-ch"+String(i+1).padStart(2,"0"))),"epilogue"];
function fromLegion26(index){
 if(!Number.isInteger(index)||index<1||index>oldIds.length)return null;
 return registry.unitById("legion",oldIds[index-1]);
}
function playlistKey(book,index){
 if(book!=="legion")return registry.playlistKey(book,index);
 const unit=registry.unit(book,index);
 return unit?"legion:"+unit.id:null;
}
root.HSBookRegistry=Object.freeze({...registry,playlistKey,fromLegion26,createRegistry:base.createRegistry});
})(typeof window!=="undefined"?window:globalThis);
