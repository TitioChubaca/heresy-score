/* Complete Descent of Angels soundtrack candidate maps, v0.19.0.
 * Each future chapter was read privately from the reader-provided MOBI.
 * Never publish the novel, event names, private scene beats, or later people.
 * All recording/source/sonic-quality assertions remain explicitly provisional.
 */
(()=>{
"use strict";
const book=window.HS_DESCENT_DATA;
if(!book||book.slug!=="descent-of-angels")return;
const albums={
 W:["Austin Wintory","The Banner Saga","https://austinwintory.bandcamp.com/album/the-banner-saga"],
 P:["Justin Bell","Pillars of Eternity (Official Soundtrack)","https://open.spotify.com/album/3QBQCycojhOJLYlHhaCgVm"],
 K:["Jan Valta","Kingdom Come: Deliverance (Original Soundtrack Essentials)","https://open.spotify.com/album/0XvTyYwQQhNXYFPbsCzmrg"],
 M:["Guillaume David","Warhammer 40,000: Mechanicus","https://warhammermusic.bandcamp.com/album/warhammer-40000-mechanicus-original-soundtrack"],
 A:["Olivier Deriviere","A Plague Tale: Innocence (Original Soundtrack)","https://open.spotify.com/album/2wD6ibumlAybToO5Mpy9pK"],
 H:["Christopher Larkin","Hollow Knight Original Soundtrack","https://christopherlarkin.bandcamp.com/album/hollow-knight-original-soundtrack"]
};
const bankRows=[
["W:We Will Not Be Forgotten",45],["W:Thunder before Lightning",169],["A:Massacre",192],
["P:Crashed Upon the Shield",60],["K:Fighting Runt",90],["W:Cut with a Keen-Edged Sword",211],
["A:In Shock",98],["P:The Dragon Thrashed and Wailed",110],["A:The Killing",88],
["P:The Endless Paths I",152],["P:Skaen",248],["W:Huddled in the Shadows",182],
["A:Strangers",141],["W:Weary the Weight of the Sun",109],["K:Brotherhood of Bravery",72],
["P:Oldsong",220],["K:From Dusk to Sunrise",127],["W:Little Did They Sleep",130],
["P:Shadow of the Sun",107],["M:Children of the Omnissiah",106],["P:Eora (Title Theme)",149],
["K:People of the Land",120],["M:Lost Civilizations",205],["K:Good Luck, Son",122],
["W:Three Days to Cross",123],["P:Gilded Vale",195],["W:An Uncertain Path",129],
["A:Father",155],["P:Engwith",324],["P:Burial Isle",110],["A:Inquisition",224],
["P:Defiance Bay",190],["W:Walls no Man has Seen",115],["K:Things Worth Living For",293],
["A:Prisoners",226],["M:Immortal Machine",58],["P:Their Hearts Grew Bold",106],
["P:Encampment",154],["K:The River Sasau Theme",114],["P:Brackenbury",108],
["P:Dyrford",275],["W:A Sunken City",102],["P:Woedica",119],["A:Escape",90],
["M:Caestus Metalican",172],["H:Resting Grounds",132],["P:The Endless Paths II",153],
["W:Into Dust",163]
];
const bank=new Map(bankRows.map(([key,seconds])=>{
 const [id]=key.split(":");const a=albums[id];if(!a||!Number.isInteger(seconds))throw Error("Catalog invalid "+key);
 return [key,{title:key.slice(2),artist:a[0],album:a[1],catalogSource:a[2],seconds}];
}));
const C=(id,motif,role)=>[id,motif,role];
const plans={
12:[
C("W:We Will Not Be Forgotten","oath","suspense"),C("W:Thunder before Lightning","oath","action"),
C("A:Massacre","violence","action"),C("P:Crashed Upon the Shield","oath","action"),
C("K:Fighting Runt","conflict","action"),C("W:Cut with a Keen-Edged Sword","oath","action"),
C("A:In Shock","dread","suspense"),C("P:The Dragon Thrashed and Wailed","dread","action"),
C("A:The Killing","conflict","action")],
13:[
C("W:Cut with a Keen-Edged Sword","oath","action"),C("A:In Shock","dread","transition"),
C("P:The Endless Paths I","secrets","suspense"),C("P:Skaen","tradition","dialogue"),
C("W:Huddled in the Shadows","secrets","dialogue"),C("A:Strangers","tradition","dialogue"),
C("W:Weary the Weight of the Sun","disillusion","closing")],
14:[
C("K:Brotherhood of Bravery","oath","aftermath"),C("P:Oldsong","caliban","atmosphere"),
C("K:From Dusk to Sunrise","caliban","atmosphere"),C("W:Little Did They Sleep","wonder","suspense"),
C("P:Shadow of the Sun","wonder","transition"),C("M:Children of the Omnissiah","imperium","atmosphere"),
C("P:Eora (Title Theme)","imperium","closing")],
15:[
C("K:People of the Land","caliban","atmosphere"),C("M:Lost Civilizations","imperium","transition"),
C("K:Good Luck, Son","oath","dialogue"),C("W:Three Days to Cross","oath","transition"),
C("K:Brotherhood of Bravery","oath","transition"),C("P:Gilded Vale","wonder","dialogue"),
C("W:An Uncertain Path","secrets","suspense"),C("A:Father","oath","dialogue"),
C("P:Engwith","imperium","dialogue")],
16:[
C("M:Lost Civilizations","imperium","transition"),C("P:Oldsong","caliban","atmosphere"),
C("A:Strangers","secrets","suspense"),C("P:Skaen","secrets","dialogue"),
C("W:Little Did They Sleep","secrets","suspense"),C("W:An Uncertain Path","secrets","dialogue"),
C("P:Burial Isle","secrets","dialogue"),C("A:Inquisition","dread","dialogue"),
C("P:Shadow of the Sun","disillusion","closing")],
17:[
C("W:We Will Not Be Forgotten","oath","atmosphere"),C("P:Defiance Bay","imperium","atmosphere"),
C("M:Children of the Omnissiah","imperium","atmosphere"),C("K:Brotherhood of Bravery","oath","atmosphere"),
C("W:Walls no Man has Seen","wonder","transition"),C("W:Thunder before Lightning","dread","suspense"),
C("A:In Shock","dread","action"),C("P:Eora (Title Theme)","imperium","atmosphere"),
C("K:Things Worth Living For","wonder","closing")],
18:[
C("P:Burial Isle","dread","suspense"),C("A:Prisoners","dread","suspense"),
C("P:Skaen","secrets","suspense"),C("M:Immortal Machine","imperium","transition"),
C("A:Father","oath","dialogue"),C("W:Huddled in the Shadows","secrets","dialogue"),
C("P:Their Hearts Grew Bold","oath","atmosphere"),C("K:Brotherhood of Bravery","oath","atmosphere"),
C("P:Eora (Title Theme)","imperium","closing")],
19:[
C("P:Eora (Title Theme)","imperium","atmosphere"),C("P:Encampment","oath","dialogue"),
C("K:People of the Land","caliban","dialogue"),C("W:Three Days to Cross","travel","transition"),
C("P:Defiance Bay","imperium","dialogue"),C("A:Strangers","secrets","dialogue"),
C("K:The River Sasau Theme","travel","atmosphere"),C("P:Brackenbury","travel","dialogue"),
C("A:Prisoners","dread","suspense"),C("W:An Uncertain Path","disillusion","suspense"),
C("K:From Dusk to Sunrise","travel","transition"),C("P:Dyrford","disillusion","dialogue"),
C("W:Weary the Weight of the Sun","disillusion","closing")],
20:[
C("P:Gilded Vale","wonder","atmosphere"),C("K:People of the Land","caliban","atmosphere"),
C("W:Little Did They Sleep","wonder","dialogue"),C("P:Brackenbury","wonder","dialogue"),
C("W:A Sunken City","secrets","transition"),C("A:Strangers","dread","suspense"),
C("W:Huddled in the Shadows","dread","suspense"),C("A:In Shock","dread","closing")],
21:[
C("M:Children of the Omnissiah","imperium","atmosphere"),C("P:Defiance Bay","imperium","dialogue"),
C("A:Strangers","secrets","dialogue"),C("P:Woedica","secrets","suspense"),
C("K:Good Luck, Son","oath","dialogue"),C("P:The Endless Paths I","secrets","suspense"),
C("A:Prisoners","dread","dialogue"),C("W:Little Did They Sleep","dread","suspense"),
C("P:Burial Isle","dread","suspense"),C("M:Immortal Machine","imperium","transition"),
C("A:Inquisition","dread","closing")],
22:[
C("W:Thunder before Lightning","dread","action"),C("A:Escape","violence","action"),
C("M:Caestus Metalican","imperium","action"),C("K:Good Luck, Son","disillusion","aftermath"),
C("P:Burial Isle","disillusion","aftermath"),C("A:Strangers","dread","suspense"),
C("M:Lost Civilizations","imperium","dialogue"),C("P:Woedica","dread","dialogue"),
C("W:Weary the Weight of the Sun","disillusion","closing")],
23:[
C("P:Encampment","oath","dialogue"),C("W:Three Days to Cross","oath","transition"),
C("A:Inquisition","dread","suspense"),C("W:An Uncertain Path","dread","transition"),
C("P:The Endless Paths I","secrets","suspense"),C("A:In Shock","dread","action"),
C("W:Cut with a Keen-Edged Sword","oath","action"),C("K:Fighting Runt","violence","action"),
C("H:Resting Grounds","dread","closing")],
24:[
C("P:The Endless Paths II","secrets","suspense"),C("A:Prisoners","dread","suspense"),
C("M:Children of the Omnissiah","imperium","suspense"),C("W:Thunder before Lightning","oath","action"),
C("P:The Dragon Thrashed and Wailed","dread","action"),C("A:Inquisition","dread","action"),
C("P:Their Hearts Grew Bold","oath","aftermath")],
25:[C("W:Into Dust","disillusion","aftermath")]
};
const offsets={
12:[0,.07,.18,.27,.35,.47,.59,.73,.89],
13:[0,.13,.31,.43,.57,.75,.89],
14:[0,.14,.31,.48,.64,.77,.91],
15:[0,.13,.26,.36,.47,.57,.68,.79,.89],
16:[0,.13,.25,.37,.46,.56,.68,.79,.91],
17:[0,.08,.22,.35,.48,.59,.72,.84,.93],
18:[0,.11,.24,.37,.48,.59,.72,.83,.92],
19:[0,.08,.17,.26,.34,.43,.51,.60,.67,.75,.83,.90,.96],
20:[0,.14,.25,.39,.51,.63,.79,.92],
21:[0,.08,.17,.27,.38,.49,.60,.69,.77,.86,.94],
22:[0,.10,.20,.30,.41,.52,.64,.78,.92],
23:[0,.11,.22,.33,.44,.57,.68,.81,.92],
24:[0,.14,.28,.43,.56,.72,.91],
25:[0]
};
const words={12:3541,13:3778,14:2991,15:4695,16:4954,17:4060,
18:4413,19:6476,20:3542,21:5173,22:4130,23:4385,24:3657,25:446};
const motifs=new Set(["oath","caliban","violence","conflict","dread","secrets","tradition","wonder","imperium","disillusion","travel"]);
const qa={status:"NOT_ANALYZED",independentAudioSource:false,structuralProfile:false,
 fullListeningReviewed:false,roleFitApproved:false,loudnessAndPeakReviewed:false};
const report=[];
for(const [key,rows] of Object.entries(plans)){
 const n=Number(key),chapter=book.chapters[n-1],positions=offsets[n];
 if(chapter?.sequenceIndex!==n||chapter?.wordCountApprox!==words[n])
  throw Error("Source chapter/manifest mismatch "+n);
 if(rows.length!==positions.length||positions[0]!==0||!positions.every((at,i)=>
    at>=0&&at<1&&(i===0||at>positions[i-1])))
  throw Error("Source chapter cue offsets invalid "+n);
 const cues=rows.map(([id,motif,role])=>{
  const v=bank.get(id);
  if(!v||!motifs.has(motif))throw Error("Unknown recording or motif "+id);
  const intensity={atmosphere:1,dialogue:1,transition:2,
   suspense:2,action:3,aftermath:1,closing:1}[role];
  if(!Number.isInteger(intensity))throw Error("Unsupported musical role "+role);
  return {uri:null,title:v.title,artist:v.artist,album:v.album,
   catalogSource:v.catalogSource,role,motifFamily:motif,intensity,
   durationApproxSeconds:v.seconds,required:true,fullAudioQA:{...qa}};
 });
 if(new Set(cues.map(c=>c.title+"|"+c.artist)).size!==cues.length)
  throw Error("Repeated recording within one chapter "+n);
 const total=cues.reduce((s,c)=>s+c.durationApproxSeconds,0);
 const target=Math.round(words[n]/197*60);
 if(total<target-45||total>target+60)
  throw Error("Catalog timing outside verified book speed at "+n);
 book.scores[n]=cues.map(c=>[c.title,c.artist]);
 book.scoreMeta[n]={...book.scoreMeta[n],
  startCue:cues[0].title,finalCueIndex:cues.length-1,
  estimatedMinutes:words[n]/197,baseEstimatedMinutes:words[n]/197,
  recordingReferences:cues,editorialPositions:positions,
  catalogDurationApproxSeconds:total,
  editorialStatus:"SOURCE_SCENE_MAPPED_AUDIO_UNVERIFIED",
  stage:"SOURCE_MAPPED_SPOTIFY_PENDING",
  sceneReview:{reviewed:true,method:"private-reader-supplied-mobi-chapter-specific",
   musicalArcMapped:true,recurringMotifsReviewed:true,
   fullAudioReviewed:false,spotifyRecordingVerified:false,
   dynamicsReviewed:false,sourceCueOffsetCount:positions.length},
  playbackPolicy:"fail-closed-exact-track-artist-duration-sequence;never-mark-sonically-approved"
 };
 chapter.startCue=cues[0].title;chapter.estimatedMinutes=words[n]/197;
 if(window.HSBookVIFullDraft?.ranges?.[n]){
  const slot=window.HSBookVIFullDraft.ranges[n];
  slot.count=cues.length;slot.approximateSeconds=total;slot.stage="SOURCE_MAPPED_SPOTIFY_PENDING";
 }
 report.push({unit:n,count:cues.length,seconds:total,targetSeconds:target,
  secondsDifference:total-target,albums:new Set(cues.map(c=>c.album)).size});
}
window.HSBookVIFullEditorial=Object.freeze({
 version:"0.19.0",unitRange:[12,25],units:report.length,
 candidates:report.reduce((s,x)=>s+x.count,0),
 catalogSourceCount:Object.keys(albums).length,uniqueRecordings:bank.size,
 reviewedThrough:25,humanFullAudioApproved:false,spotifyAccountVerified:false,
 report,motifNames:[...motifs]
});
})();