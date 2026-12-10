/* Heresy Score — chapter-source to audible-timeline contract, v0.19.1.
   Music chronology is computed from actual catalogue/Spotify recording times.
   The private manuscript, narrative events and passages must never ship.
   A PASS checks temporal alignment, not actual timbre, mix, LUFS or listening. */
(function(root){
"use strict";
function check(meta,actualSeconds=null){
 const refs=meta?.recordingReferences,positions=meta?.editorialPositions;
 const target=Number(meta?.estimatedMinutes)*60;
 if(!Array.isArray(refs)||!refs.length||!Array.isArray(positions)||
   refs.length!==positions.length||!Number.isFinite(target)||target<=0)
  return {ok:false,status:"INVALID_TIMELINE",reason:"Dados incompletos de faixa, tempo ou marcadores."};
 const durations=actualSeconds||refs.map(c=>c.durationApproxSeconds);
 if(!Array.isArray(durations)||durations.length!==refs.length||
  durations.some(t=>!Number.isFinite(t)||t<=0))
  return {ok:false,status:"INVALID_RECORDINGS",reason:"Faltam durações reais das gravações."};
 if(positions[0]!==0||positions.some((p,i)=>!Number.isFinite(p)||p<0||p>=1||
  (i>0&&p<=positions[i-1])))
  return {ok:false,status:"INVALID_ANCHORS",reason:"Marcadores editoriais sem ordem ou fora do texto."};
 const sum=durations.reduce((a,b)=>a+b,0);
 const chapterLimit=Math.min(75,Math.max(45,target*.045));
 let elapsed=0;
 const timeline=refs.map((cue,index)=>{
  const playedAtSeconds=elapsed,sourceAtSeconds=positions[index]*target;
  const deviationSeconds=playedAtSeconds-sourceAtSeconds;
  elapsed+=durations[index];
  return {index,playedAtSeconds,sourceAtSeconds,deviationSeconds,
   withinLimit:Math.abs(deviationSeconds)<=chapterLimit};
 });
 const critical=[];
 for(const point of meta?.sceneAnchorQA?.criticalPoints||[]){
  const at=Number(point.at),index=Number(point.index);
  if(!Number.isFinite(at)||at<0||at>=1||
    !Number.isInteger(index)||index<0||index>=timeline.length||
    !["entry","cover"].includes(point.mode))
   return {ok:false,status:"INVALID_CRITICAL_ANCHOR",reason:"Marco narrativo crítico inválido."};
  const sourceSecond=at*target,playedSecond=timeline[index].playedAtSeconds,
   endSecond=playedSecond+durations[index];
  const tolerance=point.mode==="entry"?Math.max(25,Math.min(40,target*.025)):15;
  const deltaSeconds=point.mode==="entry"?playedSecond-sourceSecond:
   sourceSecond<playedSecond?playedSecond-sourceSecond:
   sourceSecond>endSecond?sourceSecond-endSecond:0;
  critical.push({index,mode:point.mode,deltaSeconds,
   withinLimit:Math.abs(deltaSeconds)<=tolerance});
 }
 const bad=timeline.filter(x=>!x.withinLimit),badCritical=critical.filter(x=>!x.withinLimit);
 return {ok:!bad.length&&!badCritical.length,status:bad.length||badCritical.length?
  "NARRATIVE_DRIFT":"TEMPORALLY_ALIGNED",
  reason:bad.length||badCritical.length?
   "Entradas musicais afastadas da posição revisada no capítulo.":"Posições de entrada conferidas com tempos acumulados.",
  maxAnchorDriftSeconds:Math.round(Math.max(...timeline.map(x=>Math.abs(x.deviationSeconds)))),
  chapterLimitSeconds:chapterLimit,criticalCount:critical.length,
  criticalFailed:badCritical.length,failedPositions:bad.map(x=>x.index),
  totalDurationSeconds:sum,estimatedReadingSeconds:target,
  durationDifferenceSeconds:sum-target,timeline,critical,
  fullAudioApproved:false,kineticsValidated:false
 };
}
root.HSScoreAlignment=Object.freeze({version:"0.19.1",check});
})(typeof window!=="undefined"?window:globalThis);