// Server-bound session contract. No browser-selected identity or bearer credential.
const request=(route,data)=>fetch(route,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json","x-hs-protocol":"2"},body:JSON.stringify(data),cache:"no-store",redirect:"error"});
const selection=()=>{try{return JSON.parse(epoch()||"null")}catch{return null}};
const sameBinding=(v,o)=>validLease(v,o?.reader)&&v.stableReaderId===o?.stableReaderId;
let establishing=false;
async function refresh(){
 const g=generation,selected=epoch(),prior=read(),o=selection();
 if(blocked||!reader||!selected||o?.stableReaderId!==stableReader)return false;
 if(prior&&Date.now()+1000<(prior.highWater||0)){invalidate();return false}
 let r;try{r=await request("/grant",{})}catch{
  const v=await signed(prior?.lease);
  if(g!==generation||epoch()!==selected||blocked)return false;
  if(!sameBinding(v,o)){invalidate();return false}
  lease=v;offline=true;onlineSession=false;render();return true
 }
 if(g!==generation||epoch()!==selected||blocked)return false;
 if(!r.ok){invalidate();return false}
 const envelope=await r.json().catch(()=>null),v=await signed(envelope);
 if(g!==generation||epoch()!==selected||blocked)return false;
 if(!sameBinding(v,o)){invalidate();return false}
 try{await lock(()=>{if(g!==generation||epoch()!==selected||blocked)throw Error("stale");
  localStorage.setItem(CACHE,JSON.stringify({lease:envelope,highWater:Date.now()}));lease=v;offline=false;onlineSession=true
 })}catch{return false}
 render();return true
}
async function establish(){
 if(establishing)return false;establishing=true;
 const initial=epoch(),g=generation;
 try{
  let r,envelope,v,isOffline=false;
  try{r=await request("/grant",{})}catch{isOffline=true}
  if(g!==generation||epoch()!==initial)return false;
  if(isOffline){
   const old=read(),o=selection();envelope=old?.lease;v=await signed(envelope);
   if(!sameBinding(v,o)||Date.now()+1000<(old?.highWater||0)||!HSArqRuntime.profile(localStorage,o.reader).inspect())throw Error("recovery required");
  }else{
   if(!r.ok)throw Error("session unavailable");
   envelope=await r.json();v=await signed(envelope);
   if(!validLease(v,v?.readerId)||!v.readerId)throw Error("identity");
  }
  if(g!==generation||epoch()!==initial)return false;
  const o=selection(),same=sameBinding(v,o);
  // A changed authenticated binding cannot silently reassign an existing owner.
  if(o&&o.reader===v.readerId&&!same)throw Error("owner binding mismatch");
  await lock(async()=>{
   if(g!==generation||epoch()!==initial)throw Error("stale session");
   if(!same){invalidate();localStorage.setItem(KEY,JSON.stringify({reader:v.readerId,stableReaderId:v.stableReaderId,nonce:crypto.randomUUID()}));channel.postMessage("changed")}
   const pr=HSArqRuntime.profile(localStorage,v.readerId);
   if(isOffline&&!pr.inspect())throw Error("recovery required");
   // Remember authenticated binding separately from the volatile session. Never overwrite a conflicting mapping.
   const k="arq-c4-binding-"+v.readerId,old=localStorage.getItem(k);
   if(old!==null&&old!==v.stableReaderId)throw Error("owner binding mismatch");
   if(isOffline&&old!==v.stableReaderId)throw Error("missing binding");
   const existing=pr.inspect();
   if(old!==null&&!existing||old===null&&existing)throw Error("recovery required");
   if(existing){
    const [raw,journal,musical]=existing.values.map(JSON.parse);
    // A C4-bound generation must still be structurally valid. Never let the legacy
    // normalizer silently choose between incompatible aliases or change schema.
    if(raw!==null){
     if(raw.schemaVersion!==4||!R.get(raw.activeBookSlug)||!raw.books||Object.keys(raw.books).length!==R.list().length)throw Error("profile schema");
     for(const b of R.list()){
      const data=raw.books[b.slug];
      if(!data||data.slug!==b.slug||data.title!==b.title||data.chapterCount!==b.unitCount||!data.done||typeof data.done!=="object"||Array.isArray(data.done))throw Error("profile registry");
      if(Object.keys(data.done).some(n=>!R.unit(b.slug,Number(n))||String(Number(n))!==n))throw Error("profile unit");
     }
     const active=raw.books[raw.activeBookSlug];
     if(JSON.stringify(raw.done)!==JSON.stringify(active.done)||JSON.stringify(raw.active??null)!==JSON.stringify(active.active??null))throw Error("profile aliases");
    }
    if(journal?.protocol!==2||musical?.version!==1)throw Error("profile journal");
   }
   if(!isOffline&&old===null)localStorage.setItem(k,v.stableReaderId);
   stableReader=v.stableReaderId;blocked=false;onlineSession=!isOffline;offline=isOffline;
   await navigator.locks.request("arq-c1-profile:"+v.readerId,()=>bind(v.readerId));
   lease=v;
   if(!isOffline)localStorage.setItem(CACHE,JSON.stringify({lease:envelope,highWater:Date.now()}));
  });
  render();return true
 }catch{invalidate();return false}
 finally{establishing=false}
}
