#!/usr/bin/env node
"use strict";
/** Local, dependency-free and read-only editorial state validator. Does NOT open private MOBI. */
const fs=require("node:fs"), path=require("node:path");
const file=path.resolve(__dirname,"../../docs/editorial/LEGION_STATUS.json");
const s=JSON.parse(fs.readFileSync(file,"utf8")), errors=[];
const check=(cond,message)=>{if(!cond)errors.push(message)};
const fields=["source","editorial","catalog","temporal","audio","reader"];
check(s.schemaVersion==="hs-editorial-state-1.0","schemaVersion unexpected");
check(s.book?.slug==="legion"&&s.book.unitsTotal===27,"book/total mismatch");
check(Array.isArray(s.units)&&s.units.length===27,"27 units required");
check(s.safeguards?.privateNarrativeInRepository===false,"do not assert private narrative stored in repository");
check(s.safeguards?.productionModified===false,"must remain isolated from production");
const expect=["opening",...Array.from({length:13},(_,i)=>"p1-ch"+String(i+1).padStart(2,"0")),...Array.from({length:12},(_,i)=>"p2-ch"+String(i+1).padStart(2,"0")),"epilogue"];
const seen=new Set();
for(const [i,u] of (s.units||[]).entries()){
 check(u.sequenceIndex===i+1, "wrong sequenceIndex at "+i);
 check(u.unitId===expect[i], "wrong or revealing unitId at "+i);
 check(!seen.has(u.unitId),"duplicate unit: "+u.unitId);seen.add(u.unitId);
 for(const field of fields)check(s.statusVocabulary?.[field]?.includes(u[field]),"invalid "+field+" in "+u.unitId);
 if(u.catalog==="VERIFIED"){
  check(/^spotify:playlist:[A-Za-z0-9]+$/.test(u.spotifyPlaylistUri||""),"catalog VERIFIED without actual playlist URI: "+u.unitId);
  check(u.catalogEvidence&&(Number.isInteger(u.catalogEvidence.tracksVerified)&&u.catalogEvidence.tracksVerified>0&&u.catalogEvidence.mainRuntimeMs>0||Number.isInteger(u.catalogEvidence.tracks)&&u.catalogEvidence.tracks>0&&/READY \+ exact order/.test(u.catalogEvidence.readback)),"catalog VERIFIED without readback evidence: "+u.unitId);
 }else if(u.catalog==="NONE")check(u.spotifyPlaylistUri===null,"unsourced playlist URI: "+u.unitId);
 if(u.source==="MAPPED_PRIVATE")check(typeof u.privateEvidenceRef==="string"&&u.privateEvidenceRef.length>8,"MAPPED_PRIVATE without private evidence reference: "+u.unitId);
 if(u.editorial==="REVIEWED")check(!!u.editorialEvidence,"editorial REVIEWED without evidence: "+u.unitId);
 if(u.temporal==="QA_PASSED")check(!!u.temporalEvidence,"QA_PASSED without evidence: "+u.unitId);
 if(u.audio==="REVIEWED")check(!!u.audioEvidence,"audio REVIEWED without listening evidence: "+u.unitId);
 if(u.reader==="VALIDATED")check(!!u.readerFeedbackEvidence,"reader VALIDATED without reader feedback: "+u.unitId);
}
const forbidden=new Set(["sceneMap","plot","characters","characterNames","futureEvents","spoilerDetails","bookText","textExcerpt","narrativeSegments","futureCueNames","privateSceneAnchor"]);
function scan(x,p="root"){
 if(!x||typeof x!=="object")return;
 for(const [k,v] of Object.entries(x)){
  if(forbidden.has(k))errors.push("Potential narrative exposure: "+p+"."+k);
  scan(v,p+"."+k);
 }
}
scan(s);
if(errors.length){console.error("EDITORIAL_STATE_INVALID\n"+errors.map(x=>"- "+x).join("\n"));process.exitCode=1}
else console.log("EDITORIAL_STATE_OK: "+s.units.length+" unique units, valid evidence states, no obvious spoiler fields");
