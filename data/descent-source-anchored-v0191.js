/* Book VI: independent source-to-recording audit pass 2, v0.19.1.
   Read private MOBI passages before choosing the recording chronology.
   PUBLIC CONTENT: recordings, numeric positions, broad sonic roles only.
   NEVER add private novel prose, future scene descriptions or outcomes.
   Exact Spotify recording and full-track listening remain unverified. */
(()=>{
"use strict";
const book=window.HS_DESCENT_DATA,qa=window.HSScoreAlignment;
if(!book||book.slug!=="descent-of-angels")return;
if(!qa?.check)throw Error("Narrative anchor engine missing; refuse unverified score replacement");
const oldRefs=new Map();
for(let n=12;n<=25;n++)
 for(const c of book.scoreMeta[n]?.recordingReferences||[]){
  oldRefs.set(c.title+"|"+c.artist,c);
 }
const name={
  oath:["W","Austin Wintory"],pillars:["P","Justin Bell"],
  kingdom:["K","Jan Valta"],mechanicus:["M","Guillaume David"],
  plague:["A","Olivier Deriviere"]
};
const source={
 emperor:{
  title:"The Might of the Emperor",artist:"Nima Fakhrara",
  durationApproxSeconds:137,uri:"spotify:track:72xFRi9gTVrYOOg09d2qZ0",
  album:"Warhammer 40,000: Space Marine 2 (Original Soundtrack)",
  catalogSource:"https://warhammermusic.bandcamp.com/album/warhammer-40000-space-marine-2-original-soundtrack",
  trackSource:"https://open.spotify.com/track/72xFRi9gTVrYOOg09d2qZ0",
  fullAudioQA:{status:"NOT_ANALYZED",independentAudioSource:false,
   structuralProfile:false,fullListeningReviewed:false,
   roleFitApproved:false,loudnessAndPeakReviewed:false},
  required:true
 }
};
const oldTitle={};
for(const [key,c] of oldRefs.entries())oldTitle[c.title]=c;
const T=(title,role,motif)=>[title,role,motif];
const plans={
17:[
 T("We Will Not Be Forgotten","atmosphere","oath"),
 T("Defiance Bay","atmosphere","imperium"),
 T("Children of the Omnissiah","atmosphere","imperium"),
 T("Brotherhood of Bravery","atmosphere","oath"),
 T("Walls no Man has Seen","transition","wonder"),
 T("Thunder before Lightning","suspense","dread"),
 T("In Shock","suspense","dread"),
 T("Strangers","suspense","secrets"),
 T("The Killing","action","conflict"),
 T("The Might of the Emperor","closing","sovereign-debut")
],
18:[
 T("Burial Isle","suspense","dread"),
 T("Prisoners","suspense","dread"),
 T("Skaen","suspense","secrets"),
 T("Immortal Machine","transition","imperium"),
 T("Father","dialogue","oath"),
 T("Huddled in the Shadows","dialogue","secrets"),
 T("Their Hearts Grew Bold","atmosphere","oath"),
 T("Eora (Title Theme)","closing","imperium")
],
19:[
 T("From Dusk to Sunrise","atmosphere","caliban"),
 T("Encampment","dialogue","oath"),
 T("People of the Land","dialogue","caliban"),
 T("Three Days to Cross","transition","travel"),
 T("Defiance Bay","dialogue","imperium"),
 T("The River Sasau Theme","atmosphere","travel"),
 T("Brackenbury","dialogue","travel"),
 T("Strangers","dialogue","secrets"),
 T("Dyrford","dialogue","disillusion"),
 T("An Uncertain Path","suspense","disillusion"),
 T("Prisoners","suspense","dread"),
 T("Weary the Weight of the Sun","closing","disillusion")
],
20:[
 T("Gilded Vale","atmosphere","wonder"),
 T("People of the Land","atmosphere","caliban"),
 T("Little Did They Sleep","dialogue","wonder"),
 T("Brackenbury","dialogue","wonder"),
 T("A Sunken City","transition","secrets"),
 T("Strangers","suspense","dread"),
 T("Burial Isle","suspense","dread"),
 T("In Shock","closing","dread")
],
21:[
 T("Children of the Omnissiah","atmosphere","imperium"),
 T("Defiance Bay","dialogue","imperium"),
 T("Walls no Man has Seen","dialogue","wonder"),
 T("Woedica","suspense","secrets"),
 T("The Endless Paths I","suspense","secrets"),
 T("Prisoners","dialogue","dread"),
 T("Little Did They Sleep","suspense","dread"),
 T("Burial Isle","suspense","dread"),
 T("Immortal Machine","transition","imperium"),
 T("Inquisition","closing","dread")
],
22:[
 T("Thunder before Lightning","action","dread"),
 T("Escape","action","violence"),
 T("Caestus Metalican","action","imperium"),
 T("Good Luck, Son","aftermath","disillusion"),
 T("Burial Isle","aftermath","disillusion"),
 T("From Dusk to Sunrise","dialogue","caliban"),
 T("Lost Civilizations","dialogue","imperium"),
 T("An Uncertain Path","closing","disillusion")
],
23:[
 T("Encampment","dialogue","oath"),
 T("Three Days to Cross","transition","oath"),
 T("Inquisition","suspense","dread"),
 T("The Endless Paths I","suspense","secrets"),
 T("In Shock","action","dread"),
 T("Cut with a Keen-Edged Sword","action","oath"),
 T("Fighting Runt","action","violence"),
 T("Huddled in the Shadows","closing","dread")
],
24:[
 T("The Endless Paths II","suspense","secrets"),
 T("The Endless Paths I","suspense","secrets"),
 T("Children of the Omnissiah","suspense","imperium"),
 T("Thunder before Lightning","action","oath"),
 T("The Dragon Thrashed and Wailed","action","dread"),
 T("Inquisition","action","dread"),
 T("Their Hearts Grew Bold","aftermath","oath")
],
25:[T("Into Dust","aftermath","disillusion")]
};
const starts={
 17:[0,.04,.21,.30,.36,.46,.61,.70,.82,.906],
 18:[0,.09,.27,.475,.52,.65,.79,.88],
 19:[0,.08,.17,.24,.30,.41,.47,.53,.61,.76,.83,.96],
 20:[0,.20,.32,.45,.56,.66,.80,.91],
 21:[0,.075,.205,.30,.39,.49,.65,.74,.81,.85],
 22:[0,.14,.22,.37,.48,.575,.70,.875],
 23:[0,.125,.225,.41,.53,.615,.785,.86],
 24:[0,.15,.30,.40,.57,.68,.90],
 25:[0]
};
// The EVENT TEXT stays in the private source ledger. Public numbers only.
// "entry" must start at the passage; "cover" must audibly span the passage.
const critical={
 17:[{at:.907,index:9,mode:"entry"}],
 18:[{at:.679,index:5,mode:"cover"},{at:.999,index:7,mode:"cover"}],
 19:[{at:.763,index:9,mode:"cover"},{at:.906,index:10,mode:"cover"}],
 20:[{at:.708,index:5,mode:"cover"},{at:.907,index:7,mode:"cover"}],
 21:[{at:.704,index:6,mode:"cover"},{at:.834,index:8,mode:"cover"}],
 22:[{at:.364,index:2,mode:"cover"},{at:.548,index:5,mode:"cover"},{at:.901,index:7,mode:"cover"}],
 23:[{at:.541,index:4,mode:"cover"},{at:.721,index:5,mode:"cover"},{at:.972,index:7,mode:"cover"}],
 24:[{at:.364,index:2,mode:"cover"},{at:.902,index:6,mode:"cover"}],
 25:[{at:.924,index:0,mode:"cover"}]
};
const intensity={atmosphere:1,dialogue:1,transition:2,suspense:2,
 action:3,aftermath:1,closing:1};
const made=[];
for(let n=17;n<=25;n++){
 const chapter=book.chapters[n-1],plan=plans[n],positions=starts[n];
 if(chapter?.sequenceIndex!==n||plan.length!==positions.length)
  throw Error("Book VI source cue/index mismatch at unit "+n);
 const cues=plan.map(([title,role,motif],i)=>{
  const raw=title===source.emperor.title?source.emperor:oldTitle[title];
  if(!raw||!Number.isFinite(raw.durationApproxSeconds)||raw.durationApproxSeconds<30)
   throw Error("Unverified catalog/title at unit "+n+" item "+i+" ("+title+")");
  return {...raw,role,motifFamily:motif,intensity:intensity[role],required:true,
   fullAudioQA:{...raw.fullAudioQA,status:"NOT_ANALYZED",
    fullListeningReviewed:false,roleFitApproved:false},
   recurrenceEvidence:motif==="sovereign-debut"?
    "FIRST_MUSICAL_IDEA_NOT_YET_A_VERIFIED_LEITMOTIF":
    "MOTIF_LABEL_IS_EDITORIAL_PALETTE_NOT_CONFIRMED_MELODIC_VARIATION"};
 });
 if(new Set(cues.map(c=>c.title+"|"+c.artist)).size!==cues.length)
  throw Error("Duplicate recording within source unit "+n);
 // Current reader pace from uncorrupted real reading logs: recent good sessions
 // cluster ~208–225 words/min. 215 is a stable editorial working estimate.
 // Unit 17 has *measured* 19 minutes and must respect that observed session.
 const targetSec=n===17?19*60:chapter.wordCountApprox/215*60;
 const info={...book.scoreMeta[n],
  estimatedMinutes:targetSec/60,baseEstimatedMinutes:targetSec/60,
  finalCueIndex:cues.length-1,startCue:cues[0].title,
  catalogDurationApproxSeconds:cues.reduce((s,c)=>s+c.durationApproxSeconds,0),
  recordingReferences:cues,editorialPositions:positions,
  editorialStatus:"SOURCE_ANCHORED_AUDIO_UNVERIFIED",
  stage:"SOURCE_ANCHOR_TIMED_SPOTIFY_PENDING",
  chapterPaceBasis:n===17?"OBSERVED_CHAPTER_19_MIN":"RECENT_CLEAN_LOGS_APPROX_215_WPM",
  sceneAnchorQA:{status:"SOURCE_POSITION_REVIEWED",
   privateEvidence:"READER_SUPPLIED_MOBI_NOT_IN_REPO",
   reviewVersion:"0.19.1",
   criticalPoints:critical[n]},
  sceneReview:{reviewed:true,
   method:"private-source-passages-and-distinct-music-chronology",
   musicalArcMapped:true,recurringMotifsReviewed:true,
   calibratedToActualReadSpeed:true,fullAudioReviewed:false,
   spotifyRecordingVerified:false,dynamicsReviewed:false},
  playbackPolicy:"strict-track-identity-and-cumulative-source-position;audio-dynamics-not-certified"
 };
 const result=qa.check(info);
 if(!result.ok||Math.abs(result.durationDifferenceSeconds)>(n===25?60:60))
  throw Error("Source-based timeline QA failed for "+n+": "+JSON.stringify({
   drift:result.maxAnchorDriftSeconds,durationDelta:result.durationDifferenceSeconds,
   failedPositions:result.failedPositions,critical:result.criticalFailed}));
 book.scores[n]=cues.map(c=>[c.title,c.artist]);
 book.scoreMeta[n]=info;
 chapter.startCue=cues[0].title;chapter.estimatedMinutes=info.estimatedMinutes;
 const draft=window.HSBookVIFullDraft?.ranges?.[n];
 if(draft){
  draft.count=cues.length;draft.approximateSeconds=info.catalogDurationApproxSeconds;
  draft.stage=info.stage;
 }
 made.push({unit:n,cues:cues.length,targetSec:Math.round(targetSec),
  catalogSec:info.catalogDurationApproxSeconds,
  worstDriftSec:result.maxAnchorDriftSeconds,
  criticalPoints:result.criticalCount,
  timingPass:result.ok,fullAudioQA:false});
}
const all=[];
for(let n=12;n<=25;n++)all.push(...(book.scoreMeta[n].recordingReferences||[]));
const albums=new Set(all.map(c=>c.album).filter(Boolean)),
 keys=new Set(all.map(c=>c.title+"|"+c.artist));
window.HSBookVIFullEditorial=Object.freeze({
 version:"0.19.1",unitRange:[12,25],units:14,
 candidates:all.length,catalogSourceCount:albums.size,
 uniqueRecordings:keys.size,reviewedThrough:25,
 humanFullAudioApproved:false,spotifyAccountVerified:false,
 report:Array.from({length:14},(_,i)=>{
  const n=i+12,c=book.scoreMeta[n],s=c.recordingReferences.reduce((a,t)=>a+t.durationApproxSeconds,0);
  return {unit:n,count:c.recordingReferences.length,seconds:s,
   targetSeconds:Math.round(c.estimatedMinutes*60),
   secondsDifference:s-Math.round(c.estimatedMinutes*60),
   albums:new Set(c.recordingReferences.map(x=>x.album)).size};
 })
});
window.HSBookVIAnchorRevision=Object.freeze({
 version:"0.19.1",revisedUnits:made.length,
 audioApproved:false,sourceAnchorsMeasured:true,
 emperorThemeStatus:"INTRODUCED_NOT_SONICALLY_VALIDATED",report:made});
})();