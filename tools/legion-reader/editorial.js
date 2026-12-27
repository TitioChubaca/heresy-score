"use strict";
// Only aggregates cross the build boundary. Never export a cue, motif name,
// text length, source position, title, URL, character or plot description.
const vm=require("node:vm");
const {estimate}=require("../editorial/pace.cjs");
function evidence(read,registry,catalog){
 const ctx={window:{}},baseline=new Map();
 for(const source of ["scripts/score-alignment-qa","scripts/music-quality-gate",
  "data/eisenstein-score","data/fulgrim-score","data/fulgrim-future-scores","data/fulgrim-ch09-bridge",
  "data/descent-of-angels","data/descent-of-angels-future-scores","data/descent-next-scene-review",
  "data/descent-ch09-ch11-cinematic","data/descent-rest-of-book-cinematic","data/descent-source-anchored-v0191"]){
  // Retain only the comparable drift of the original edit before the 0.19.1 correction.
  if(source==="data/descent-source-anchored-v0191"){
   for(const [n,meta] of Object.entries(ctx.window.HS_DESCENT_DATA.scoreMeta)){
    const audit=ctx.window.HSScoreAlignment.check(meta);
    if(audit.timeline)baseline.set(+n,audit.maxAnchorDriftSeconds);
   }
  }
  vm.runInNewContext(read(source+".js"),ctx);
 }
 const w=ctx.window,legacy={"flight-of-the-eisenstein":{scores:ctx.SCORES,scoreMeta:ctx.SCORE_META},
  fulgrim:w.HS_FULGRIM_DATA,"descent-of-angels":w.HS_DESCENT_DATA};
 const legion=JSON.parse(read("docs/LEGION_V020_STRUCTURE_SAFE.json")).units;
 const result={};
 for(const b of registry.list()){
  const book=legacy[b.slug],seen=new Set();
  for(const u of b.units){
   const key=registry.playlistKey(b.slug,u.index),score=catalog[key],meta=book?.scoreMeta?.[u.index];
   const cues=meta?.recordingReferences||book?.scores?.[u.index]||[];
   const count=score?.count||score?.durations?.length||cues.length;
   const tracks=cues.length?cues:Array.from({length:count},()=>({}));
   const qa=w.HSMusicQA.review(tracks);
   const alignment=w.HSScoreAlignment.check(meta);
   const families=new Set(cues.map(c=>c.motifFamily).filter(Boolean));
   const recurring=[...families].filter(x=>seen.has(x)).length;
   for(const f of families)seen.add(f);
   const row={count,analyzed:qa.structurallyAnalyzed,listened:qa.fullyListened,approved:qa.approved,
    families:families.size,recurring,documented:cues.filter(c=>c.recurrenceEvidence).length,
    references:cues.filter(c=>/^spotify:track:[a-zA-Z0-9]{22}$/.test(c.uri)).length,
    aligned:alignment.timeline?alignment.ok:null,critical:alignment.criticalCount||0,
    failed:alignment.criticalFailed||0,drift:alignment.maxAnchorDriftSeconds??null};
   if(b.slug==="descent-of-angels"&&u.index>=17&&baseline.has(u.index)&&alignment.timeline)
    row.previousDrift=baseline.get(u.index);
   if(b.slug==="legion"){
    const structure=legion.find(x=>x.unitId===u.id);
    row.paces=estimate(structure,score?.durations||[]).map(({ppm,readingMs})=>[ppm,readingMs]);
   }
   const seconds=alignment.totalDurationSeconds||meta?.publishedCatalogRuntimeSeconds||meta?.catalogDurationApproxSeconds;
   if(Number.isFinite(seconds)&&seconds>0)row.catalogMs=Math.round(seconds*1000);
   if(Number.isFinite(meta?.estimatedMinutes)&&meta.estimatedMinutes>0)row.target=Math.round(meta.estimatedMinutes*60000);
   result[key]=row;
  }
 }
 return result;
}
module.exports={evidence};
