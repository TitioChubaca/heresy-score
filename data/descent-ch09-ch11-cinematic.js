/* Descent of Angels: actual Chapters IX–XI, technical units 10–12.
   The reader-provided MOBI was reviewed chapter by chapter. This PUBLIC
   module includes only music, relative numbers and generic musical roles.
   No source prose, future story, character names or private scene maps.
   Album timing and composer != Spotify verification or full audio approval. */
(()=>{
"use strict";
const data=window.HS_DESCENT_DATA;
if(!data||data.slug!=="descent-of-angels")return;
const OD="Olivier Deriviere",MP="Marcin Przybyłowicz",MS="Mikolai Stroinski";
const plans=[
 {n:10,tracks:[
  ["Kaer Morhen",MP,155,"atmosphere",1,"caliban-home"],
  ["The Shelter",OD,181,"atmosphere",1,"caliban-home"],
  ["The Vagabond",MP,167,"dialogue",2,"knightly-path"],
  ["Spikeroog",MS,185,"transition",2,"knightly-path"],
  ["Roundtable Hold","Tsukasa Saitoh",141,"dialogue",1,"order-oath"],
  ["Father",OD,155,"dialogue",1,"order-oath"],
  ["Adulthood",OD,135,"dialogue",1,"order-oath"],
  ["Whispers of Oxenfurt",MS,154,"dialogue",2,"hidden-unease"],
  ["The Inquisition",OD,224,"suspense",2,"looming-conflict"],
  ["Strangers",OD,141,"dialogue",1,"hidden-unease"],
  ["Together Forever",OD,135,"aftermath",1,"order-oath"],
  ["Beyond The Horizon",OD,228,"closing",2,"caliban-home"]
 ]},
 {n:11,tracks:[
  ["Strangers",OD,141,"atmosphere",1,"hidden-unease"],
  ["Prisoners",OD,225,"suspense",2,"looming-conflict"],
  ["The Shelter",OD,181,"dialogue",1,"order-oath"],
  ["The Inquisition",OD,224,"suspense",2,"looming-conflict"],
  ["The Hunter's Path",MP,172,"transition",2,"knightly-path"],
  ["In Shock",OD,98,"action",3,"looming-conflict"],
  ["The Killing",OD,88,"action",3,"looming-conflict"],
  ["The Rats",OD,91,"closing",3,"looming-conflict"]
 ]},
 {n:12,tracks:[
  ["The Wrath",OD,156,"action",3,"looming-conflict"],
  ["Massacre",OD,192,"action",3,"looming-conflict"],
  ["Witch Hunters",MS,160,"action",3,"knightly-path"],
  ["Mt. Gelmir","Yoshimi Kudo",164,"suspense",2,"caliban-unease"],
  ["The Inquisition",OD,224,"suspense",2,"looming-conflict"],
  ["The Killing",OD,88,"action",3,"looming-conflict"],
  ["The Rats",OD,91,"closing",3,"looming-conflict"]
 ]}
];
const fullQA={status:"NOT_ANALYZED",independentAudioSource:false,
 structuralProfile:false,fullListeningReviewed:false,roleFitApproved:false};
const report=[];
for(const plan of plans){
 const n=plan.n,chapter=data.chapters[n-1],score=data.scores,meta=data.scoreMeta;
 if(chapter?.sequenceIndex!==n)throw Error("Unexpected Book VI index "+n);
 const target=Math.round(chapter.wordCountApprox*60/197);
 const total=plan.tracks.reduce((s,t)=>s+t[2],0);
 if(Math.abs(total-target)>35)throw Error("Duration outside budget for "+n);
 if(new Set(plan.tracks.map(x=>x[0]+"|"+x[1])).size!==plan.tracks.length)
  throw Error("Duplicate recording within "+n);
 let elapsed=0;const positions=[];
 const cues=plan.tracks.map(([title,artist,durationApproxSeconds,role,intensity,motifFamily])=>{
  positions.push(Math.round(elapsed/total*1000)/1000);elapsed+=durationApproxSeconds;
  return {uri:null,title,artist,role,intensity,motifFamily,durationApproxSeconds,
   required:true,fullAudioQA:{...fullQA}};
 });
 score[n]=cues.map(({title,artist})=>[title,artist]);
 meta[n]={...meta[n],estimatedMinutes:chapter.wordCountApprox/197,
  baseEstimatedMinutes:chapter.wordCountApprox/197,
  startCue:cues[0].title,finalCueIndex:cues.length-1,
  editorialPositions:positions,recordingReferences:cues,
  catalogDurationApproxSeconds:total,
  editorialStatus:"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED",
  stage:"SOURCE_MAPPED_SPOTIFY_PENDING",
  sceneReview:{reviewed:true,privateSource:"reader_supplied_mobi",
   reviewScope:"chapter_specific_sequential_passages",musicalArcMapped:true,
   recurringFamiliesReviewed:true,fullAudioReviewed:false,
   spotifyRecordingVerified:false,dynamicsReviewed:false},
  recordingSources:[
   "Official A Plague Tale: Innocence recording catalog",
   "Official The Witcher 3 soundtrack catalog",
   "Official Elden Ring soundtrack catalog"],
  playbackPolicy:"exact-title-composer-duration-order-readback;no-silent-substitution;full-audio-QA-pending"
 };
 chapter.startCue=cues[0].title;chapter.estimatedMinutes=chapter.wordCountApprox/197;
 if(window.HSBookVIFullDraft?.ranges?.[n]){
  const slot=window.HSBookVIFullDraft.ranges[n];
  slot.count=cues.length;slot.approximateSeconds=total;slot.stage=meta[n].stage;
 }
 report.push({unit:n,tracks:cues.length,catalogSeconds:total,
  targetSeconds:target,secondsDifference:total-target});
}
window.HSBookVICinematic0911=Object.freeze({version:"0.18.5",units:[10,11,12],
 editorialStatus:"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED",fullAudioReviewed:false,
 spotifyAccountVerified:false,report});
})();