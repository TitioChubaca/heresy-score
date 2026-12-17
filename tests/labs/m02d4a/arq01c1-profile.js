/* C1: profile storage adapter. One active generation per synthetic reader.
   Staging is invisible until the pointer is committed. Never restore over a live profile. */
(function(root){
"use strict";
const exact=(x,ks)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).every(k=>ks.includes(k));
const clone=x=>JSON.parse(JSON.stringify(x));
const emptyJournal=()=>({version:1,protocol:2,pending:{},conflicts:{},reopened:{},receipts:{},archive:{}});
const emptyMusic=()=>({version:1,uncertain:[],created:[],confirmed:[]});
const logical=o=>["arq-b2-reading-"+o,"arq-b2-journal-"+o,"arq-b3-music-"+o];
const pointer=o=>"arq-c1-profile-"+o;
function profile(storage,owner){
 if(!/^synthetic-[ab]$/.test(owner))throw Error("synthetic profile only");
 const keys=logical(owner),pk=pointer(owner);
 const selected=()=>storage.getItem(pk);
 const validId=id=>typeof id==="string"&&/^[a-f0-9]{32}$/.test(id);
 const path=(id,i)=>keys[i]+":"+id;
 function inspect(){
  const id=selected();
  if(id===null)return null;
  if(!validId(id))throw Error("corrupt pointer");
  const values=keys.map((_,i)=>storage.getItem(path(id,i)));
  if(values.some(v=>v===null))throw Error("incomplete active profile");
  return {id,values};
 }
 function activate(values,{legacy=null,expected=null}={}){
  if(selected()!==expected||expected!==null)throw Error("destination not empty");
  const old=keys.map(k=>storage.getItem(k));
  if(legacy===null?old.some(x=>x!==null):JSON.stringify(old)!==JSON.stringify(legacy))throw Error("legacy or changed destination");
  const id=root.crypto.randomUUID().replaceAll("-","");
  try{
   values.forEach((v,i)=>storage.setItem(path(id,i),v));
   if(selected()!==null||JSON.stringify(keys.map(k=>storage.getItem(k)))!==JSON.stringify(old))throw Error("destination changed");
   storage.setItem(pk,id);
  }catch(e){if(selected()!==id)for(let i=0;i<3;i++)try{storage.removeItem(path(id,i))}catch{};throw e}
  return id;
 }
 function open(){
  const found=inspect();if(found)return found.id;
  return activate([JSON.stringify(null),JSON.stringify(emptyJournal()),JSON.stringify(emptyMusic())]);
 }
 function adapter(id){
  const index=k=>{const i=keys.indexOf(k);if(i<0)throw Error("unknown key");if(selected()!==id)throw Error("stale profile");inspect();return i};
  return Object.freeze({getItem:k=>storage.getItem(path(id,index(k))),setItem:(k,v)=>storage.setItem(path(id,index(k)),v)});
 }
 return Object.freeze({inspect,open,adapter,activate,legacy:()=>keys.map(k=>storage.getItem(k)),keys,selected});
}
function musicJournal(raw,owner,registry){
 if(!exact(raw,["version","uncertain","created","confirmed"])||raw.version!==1||!Array.isArray(raw.uncertain)||!Array.isArray(raw.created)||raw.uncertain.length>200||raw.created.length>67||raw.confirmed!==undefined&&(!Array.isArray(raw.confirmed)||raw.confirmed.length>200))throw Error("music journal");
 const account=owner==="synthetic-a"?"MockA":"MockB",unique=new Set(),ids=new Set();
 const result={version:1,uncertain:[],created:[],confirmed:[]};
 for(const pair of raw.uncertain){
  if(!Array.isArray(pair)||pair.length!==2)throw Error("music pair");
  const [key,entry]=pair,p=entry?.payload,op=entry?.operation;
  const extras={createPlaylist:["name"],replaceItems:["playlistId","uris"],renamePlaylist:["playlistId","name"],play:["playlistId","positionMs"],pause:[],next:[],previous:[]}[op];
  if(!exact(entry,["operation","payload"])||!extras||!exact(p,["accountId","book","unit","deviceId","commandId",...extras])||p.accountId!==account||p.deviceId!=="MockDevice"||!registry.unit(p.book,p.unit)||!/^[a-f0-9]{32}$/.test(p.commandId)||ids.has(p.commandId))throw Error("music intent");
  if(extras.includes("name")&&(typeof p.name!=="string"||!p.name.startsWith("Synthetic ")||p.name.length>100))throw Error("music name");
  if(extras.includes("playlistId")&&!/^MockPlaylist[A-Za-z0-9]+$/.test(p.playlistId))throw Error("music playlist");
  if(op==="replaceItems"&&(!Array.isArray(p.uris)||p.uris.length<1||p.uris.length>10||!p.uris.every(x=>/^spotify:track:Mock[A-Za-z0-9]+$/.test(x))))throw Error("music tracks");
  if(op==="play"&&(!Number.isSafeInteger(p.positionMs)||p.positionMs<0))throw Error("music position");
  const expected=op==="createPlaylist"?[account,"unit",p.book,p.unit].join(":"):["replaceItems","renamePlaylist"].includes(op)?[account,"playlist",p.playlistId].join(":"):account+":playback";
  if(key!==expected||unique.has(key))throw Error("music key");unique.add(key);ids.add(p.commandId);result.uncertain.push([key,clone(entry)]);
 }
 const createdKeys=new Set(),createdIds=new Set();
 for(const pair of raw.created){
  if(!Array.isArray(pair)||pair.length!==2)throw Error("music creation");
  const [key,v]=pair,[a,t,b,n]=String(key).split(":");
  if(a!==account||t!=="unit"||!registry.unit(b,Number(n))||key!==[a,t,b,Number(n)].join(":")||!exact(v,["id"])||!/^MockPlaylist[A-Za-z0-9]+$/.test(v.id)||createdKeys.has(key)||createdIds.has(v.id))throw Error("music receipt");
  createdKeys.add(key);createdIds.add(v.id);result.created.push([key,clone(v)]);
 }
 for(const pair of raw.confirmed??[]){
  if(!Array.isArray(pair)||pair.length!==2)throw Error("music receipt");
  const [id,v]=pair;if(!exact(v,["operation","payload","data"])||id!==v.payload?.commandId||ids.has(id))throw Error("music receipt scope");
  const {operation,payload,data}=v;
  const key=operation==="createPlaylist"?[account,"unit",payload.book,payload.unit].join(":"):["replaceItems","renamePlaylist"].includes(operation)?[account,"playlist",payload.playlistId].join(":"):account+":playback";
  musicJournal({version:1,uncertain:[[key,{operation,payload}]],created:[]},owner,registry);
  if(operation==="createPlaylist"?(!exact(data,["id"])||!/^MockPlaylist[A-Za-z0-9]+$/.test(data.id)):(!exact(data,[])&&data!==null))throw Error("music receipt result");
  ids.add(id);result.confirmed.push([id,clone(v)]);
 }
 return result;
}
function createBackup({registry,readingBackup,validateJournal,books}){
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 function exportAll(owner,state,journal,music){
  return {version:2,owner,reading:readingBackup.exportSnapshot(owner,state,journal).reading,journal:validateJournal(journal,owner),music:musicJournal(music,owner,registry)};
 }
 function validate(raw,owner){
  if(!exact(raw,["version","owner","reading","journal","music"])||raw.version!==2||raw.owner!==owner)throw Error("snapshot scope");
  const next=exportAll(owner,raw.reading,raw.journal,raw.music);
  if(stable(raw)!==stable(next))throw Error("snapshot not canonical");
  return next;
 }
 function restore(raw,owner,store){
  const v=validate(raw,owner);
  return store.activate([JSON.stringify(v.reading),JSON.stringify(v.journal),JSON.stringify(v.music)]);
 }
 function migrateLegacy(owner,store,{approved}={}){
  if(approved!==true||store.selected()!==null)throw Error("explicit empty migration required");
  const old=store.legacy();if(!old[0])throw Error("missing legacy state");
  const raw=JSON.parse(old[0]);
  if(!raw||![3,4].includes(raw.schemaVersion)||!registry.get(raw.activeBookSlug))throw Error("legacy schema");
  // Reject malformed metadata before the old migrator can normalize it away.
  const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
  if(raw.books!==undefined&&!object(raw.books))throw Error("invalid legacy books");
  if(raw.done!==undefined&&!object(raw.done))throw Error("invalid legacy alias");
  for(const [slug,b] of Object.entries(raw.books||{})){
   const meta=registry.get(slug);if(!meta||!object(b))throw Error("unknown legacy book");
   if(b.slug!==undefined&&b.slug!==slug||b.title!==undefined&&b.title!==meta.title||b.chapterCount!==undefined&&b.chapterCount!==meta.unitCount)throw Error("legacy registry mismatch");
   if(b.done!==undefined&&!object(b.done))throw Error("invalid legacy logs");
  }
  // Reject conflicting aliases instead of letting the old migration choose a winner.
  const b=raw.books?.[raw.activeBookSlug];
  if(b&&raw.done!==undefined&&stable(b.done)!==stable(raw.done))throw Error("divergent legacy logs");
  if(b&&raw.active!==undefined&&stable(b.active??null)!==stable(raw.active??null))throw Error("divergent legacy session");
  if(raw.schemaVersion===3&&raw.activeBookSlug!==books.IV&&!b)throw Error("ambiguous legacy aliases");
  const state=books.migrate(clone(raw));
  const journal=old[1]?JSON.parse(old[1]):emptyJournal();
  // Nonempty v1 must be reconciled by explicit B3 migration; never manufacture receipts.
  if(journal.protocol!==2)throw Error("explicit journal migration required");
  const snap=exportAll(owner,state,journal,old[2]?JSON.parse(old[2]):emptyMusic());
  const nonempty=v=>v!==undefined&&v!==null&&v!==""&&(typeof v!=="object"||Object.keys(v).length>0);
  const credentials=new Set(["token","accessToken","refreshToken","clientSecret","anonKey","password","recoveryCode"]);
  function noLoss(original,projected,path=[]){
   if(original===null||typeof original!=="object"){
    if(stable(original)!==stable(projected)&&nonempty(original))throw Error("unmapped legacy value");
    return;
   }
   if(Array.isArray(original)){
    if(!Array.isArray(projected)||original.length!==projected.length)throw Error("unmapped legacy array");
    original.forEach((v,i)=>noLoss(v,projected[i],path.concat(i)));return;
   }
   for(const [k,v] of Object.entries(original)){
    if((path[0]==="cloud"||path[0]==="spotify")&&credentials.has(k))continue;
    if(k==="schemaVersion"&&path.length===0)continue;
    if(!nonempty(v))continue;
    if(projected?.[k]===undefined){
     // Empty audit snapshots created by the existing book migrator are harmless; nonempty data blocks.
     if(k==="spotifyAuditSnapshot"&&Object.values(v).every(x=>!nonempty(x)))continue;
     throw Error("unmapped legacy field");
    }
    noLoss(v,projected[k],path.concat(k));
   }
  }
  noLoss(raw,snap.reading);noLoss(state,snap.reading);
  return store.activate([JSON.stringify(snap.reading),JSON.stringify(snap.journal),JSON.stringify(snap.music)],{legacy:old});
 }
 return Object.freeze({exportAll,validate,restore,migrateLegacy});
}
root.HSArqRuntime=Object.freeze({profile,createBackup,musicJournal,emptyJournal,emptyMusic});
})(typeof window!=="undefined"?window:globalThis);
