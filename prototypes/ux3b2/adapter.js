'use strict';
(function(root){
const IV='flight-of-the-eisenstein',V='fulgrim',VI='descent-of-angels';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const defaults=[
 {slug:IV,title:'The Flight of the Eisenstein',author:'James Swallow',number:4,chapterCount:17},
 {slug:V,title:'Fulgrim',author:'Graham McNeill',number:5,chapterCount:25},
 {slug:VI,title:'Descent of Angels',author:'Mitchel Scanlon',number:6,chapterCount:25}
];
function units(book){
 if(Array.isArray(book.units)){
  if(!book.units.length||book.units.some((u,i)=>!u||u.index!==i+1||typeof u.label!=='string'||!u.label.trim()))throw Error('Invalid unit manifest');
  return book.units.map(u=>({index:u.index,label:u.label,id:u.id||null,kind:u.kind||null,chapterNumber:u.chapterNumber??null}));
 }
 const count=book.chapterCount;
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Invalid chapter count');
 if(book.slug===VI&&count!==25)throw Error('Invalid Book VI sequence');
 return Array.from({length:count},(_,i)=>({index:i+1,label:book.slug===VI?(i===0?'Prelude':i===24?'Aftermath':'Capítulo '+i):'Capítulo '+String(i+1).padStart(2,'0')}));
}
function project({state,registry,catalog=registry?registry.list().map(b=>({...b,number:b.order,series:registry.series(b.seriesId)?.title,universeId:registry.series(b.seriesId)?.universeId})):defaults,archiveByBook={},capabilitiesByBook={},historicalByBook={}}){
 if(!record(state)||!record(state.books)||!Array.isArray(catalog))throw Error('Invalid state/catalog');
 const seen=new Set(),details=Object.create(null);
 const books=catalog.map(m=>{
  if(!m||!safeId(m.slug)||seen.has(m.slug)||!Number.isInteger(m.number)||m.number<1)throw Error('Invalid catalog identity');
  seen.add(m.slug);const us=units(m),b=own(state.books,m.slug)?state.books[m.slug]:{},done=record(b?.done)?b.done:{};
  const complete=us.filter(u=>own(done,String(u.index))&&record(done[u.index])&&!own(b?.pendingReopens,u.index));
  const completed=new Set(complete.map(u=>u.index));let clearance=0;
  while(completed.has(clearance+1))clearance++;
  const session=record(b?.active)&&Number.isInteger(b.active.chapter)&&us.some(u=>u.index===b.active.chapter)&&!completed.has(b.active.chapter)?b.active:null;
  const next=session?us.find(u=>u.index===session.chapter):us.find(u=>!completed.has(u.index));
  const historical=own(historicalByBook,m.slug)&&historicalByBook[m.slug]===true&&!session&&!Object.keys(b?.pendingReopens||{}).length&&complete.length<us.length;
  const status=complete.length===us.length||historical?'done':complete.length||session?'reading':b?.status==='completed'?'unknown':'new';
  const source=own(archiveByBook,m.slug)&&Array.isArray(archiveByBook[m.slug])?archiveByBook[m.slug]:[];
  const archive=source.filter(e=>e&&safeId(e.id)&&typeof e.name==='string'&&['people','world'].includes(e.kind)&&Number.isInteger(e.unlock)&&e.unlock>=1&&e.unlock<=clearance).map(e=>({id:e.id,name:e.name,kind:e.kind,caption:'Registro desbloqueado',unlocked:true,...(e.artUnlock!==undefined&&Number.isInteger(e.artUnlock)&&e.artUnlock>=1&&e.artUnlock<=clearance&&['zahariel','nemiel','caliban'].includes(e.tile)?{tile:e.tile,artApproved:true}:{})}));
  const caps=own(capabilitiesByBook,m.slug)?capabilitiesByBook[m.slug]:{};
  details[m.slug]=Object.freeze({units:Object.freeze(us.map(u=>Object.freeze({...u,completed:completed.has(u.index)}))),clearance,seriesId:m.seriesId||null,universeId:m.universeId||null,themeId:m.themeId||null,volumeLabel:m.volumeLabel||null,activeUnit:session?.chapter??null,nextUnit:next?.index??null,playlistKey:next?(registry?registry.playlistKey(m.slug,next.index):m.slug+':'+next.index):null});
  return {id:m.slug,title:m.title,author:m.author||'',series:m.series||'Horus Heresy',seriesId:m.seriesId||null,themeId:m.themeId||null,order:m.number,status,historical,progress:historical||status==='unknown'?null:Math.floor(100*complete.length/us.length),totalUnits:us.length,completedUnits:complete.length,currentUnit:status==='reading'?next?.label||'':'',updatedAt:Math.max(0,...complete.map(u=>{const t=Date.parse(done[u.index].finishedAt||'');return Number.isFinite(t)?Math.max(0,t):0})),capabilities:{reading:caps?.reading===true,music:caps?.music===true,history:caps?.history===true,archive:caps?.archive===true},archive:caps?.archive===true?archive:[],imperialNumeral:false,artApproved:m.artApproved===true,art:m.art};
 });
 const selected=books.find(b=>b.id===state.activeBookSlug&&b.status==='reading');
 const active=books.find(b=>details[b.id].activeUnit!==null)||selected||books.filter(b=>b.status==='reading').sort((a,b)=>b.updatedAt-a.updatedAt)[0];
 const snapshot=root.HSInterface.normalize({version:1,collectionLabel:'Heresy Score · Biblioteca',sync:'unverified',books,activeId:active?.id});
 return Object.freeze({snapshot,details:Object.freeze(details)});
}
root.HSBookCompatibility=Object.freeze({project,units});
})(globalThis);
