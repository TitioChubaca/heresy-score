"use strict";
// Contract adapter, not an identity provider. Proof callbacks are trusted server inputs.
// In-memory only, never ship this module in the client distribution.
const crypto=require("node:crypto"),assert=require("node:assert/strict");
const hash=s=>crypto.createHash("sha256").update(s).digest();
const opaque=()=>crypto.randomBytes(32).toString("base64url");
const id=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
function create({prove,clock=Date.now}){
 assert.equal(typeof prove,"function");const readers=new Map(),subjects=new Map(),owners=new Map(),sessions=new Map();
 const issue=r=>{const credential=opaque();sessions.set(hash(credential).toString("hex"),{readerId:r.readerId,generation:r.generation,expires:clock()+120000});return credential};
 const descriptor=r=>Object.freeze({readerId:r.readerId,owner:r.owner,generation:r.generation});
 const recoverSecret=r=>{const recovery=opaque();r.recovery=hash(recovery);return recovery};
 function enroll(subject,owner,proof){
  if(!id(subject)||!id(owner)||subjects.has(subject)||owners.has(owner)||prove({subject,owner,proof})!==true)throw Error("binding denied");
  const r={readerId:crypto.randomUUID(),owner,subject,generation:1};readers.set(r.readerId,r);subjects.set(subject,r.readerId);owners.set(owner,r.readerId);
  return {...descriptor(r),recovery:recoverSecret(r),session:issue(r)};
 }
 function login(subject,proof){
  const r=readers.get(subjects.get(subject));if(!r||prove({subject,owner:r.owner,proof})!==true)throw Error("proof denied");
  return {...descriptor(r),session:issue(r)};
 }
 function resolve(credential){
  if(typeof credential!=="string"||credential.length!==43)return null;
  const s=sessions.get(hash(credential).toString("hex")),r=s&&readers.get(s.readerId);
  return r&&s.generation===r.generation&&s.expires>clock()?descriptor(r):null;
 }
 function recover(readerId,newSubject,recovery,proof){
  const r=readers.get(readerId);
  if(!r||!id(newSubject)||subjects.has(newSubject)&&subjects.get(newSubject)!==readerId||typeof recovery!=="string"||recovery.length!==43||!crypto.timingSafeEqual(hash(recovery),r.recovery)||prove({subject:newSubject,owner:r.owner,proof})!==true)throw Error("recovery denied");
  subjects.delete(r.subject);r.subject=newSubject;subjects.set(newSubject,readerId);r.generation++;
  return {...descriptor(r),recovery:recoverSecret(r),session:issue(r)};
 }
 function logout(credential){if(typeof credential==="string")sessions.delete(hash(credential).toString("hex"))}
 return Object.freeze({enroll,login,recover,resolve,logout});
}
module.exports={create};
