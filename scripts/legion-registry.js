/* Opt-in extension for the isolated local candidate. Historical registry is unchanged. */
(function(root){
"use strict";
const base=root.HSBookRegistry,series=base.series("horus-heresy"),units=[
 {index:1,id:"opening",part:0,kind:"opening",chapterNumber:null,label:"Abertura"},
 ...[1,2].flatMap(part=>Array.from({length:12},(_,i)=>({
  index:2+(part-1)*12+i,id:"p"+part+"-ch"+String(i+1).padStart(2,"0"),
  part,kind:"chapter",chapterNumber:i+1,label:"Parte "+(part===1?"I":"II")+" · Capítulo "+String(i+1).padStart(2,"0")
 }))),
 {index:26,id:"epilogue",part:2,kind:"epilogue",chapterNumber:null,label:"Epílogo"}
];
const registry=base.createRegistry({series:[series],books:[...base.list(),{
 slug:"legion",title:"Legion",author:"Dan Abnett",seriesId:series.id,order:7,volumeLabel:"VII",units
}]});
root.HSBookRegistry=Object.freeze({...registry,createRegistry:base.createRegistry});
})(typeof window!=="undefined"?window:globalThis);
