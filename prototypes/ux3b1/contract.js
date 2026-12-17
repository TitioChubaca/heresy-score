'use strict';
(function(root){
const str=(v,n=240)=>typeof v==='string'?v.trim().slice(0,n):'';
const key=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:null;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:null;
const artKeys=new Set(['fulgrim','caliban']);
const tiles=new Set(['zahariel','nemiel','caliban']);
const safeColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:'#374151';
function normalize(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.books))throw Error('Contrato de catálogo incompatível');
 const ids=new Set(),books=[];
 for(const b of raw.books){
  if(!b||!key(b.id)||ids.has(b.id)||!str(b.title)||!str(b.series)||!['done','reading','new','unknown'].includes(b.status))throw Error('Registro inválido ou duplicado');
  const order=integer(b.order,1,100000),progress=b.progress===null?null:integer(b.progress,0,100);
  if(order===null||(progress===null&&!(b.status==='unknown'||(b.status==='done'&&b.historical===true)))||(b.status==='done'&&progress!==100&&!(progress===null&&b.historical===true))||(b.status==='new'&&progress!==0)||(b.status==='reading'&&progress===100))throw Error('Progresso ou ordem inválidos');
  ids.add(b.id);
  const entries=b.capabilities?.archive===true&&Array.isArray(b.archive)?b.archive.filter(x=>x&&x.unlocked===true&&key(x.id)&&str(x.name)&&['people','world'].includes(x.kind)).map(x=>Object.freeze({id:x.id,name:str(x.name),kind:x.kind,caption:str(x.caption),tile:x.artApproved===true&&tiles.has(x.tile)?x.tile:null,artApproved:x.artApproved===true})): [];
  const total=integer(b.totalUnits,1,100000),completed=total===null?null:integer(b.completedUnits,0,total);
  books.push(Object.freeze({id:b.id,title:str(b.title),author:str(b.author),series:str(b.series),seriesId:key(b.seriesId)||null,themeId:key(b.themeId)||null,historical:b.historical===true,order,status:b.status,progress,totalUnits:total,completedUnits:completed,currentUnit:str(b.currentUnit,80),updatedAt:integer(b.updatedAt,0,Number.MAX_SAFE_INTEGER)||0,colors:Object.freeze([safeColor(b.colors?.[0]),safeColor(b.colors?.[1])]),artApproved:b.artApproved===true,art:b.artApproved===true&&artKeys.has(b.art)?b.art:null,imperialNumeral:b.imperialNumeral===true,archive:Object.freeze(entries),capabilities:Object.freeze({music:b.capabilities?.music===true,history:b.capabilities?.history===true,archive:b.capabilities?.archive===true,reading:b.capabilities?.reading===true})}));
 }
 const activeId=key(raw.activeId),lastCompletedId=key(raw.lastCompletedId);
 const active=books.find(b=>b.id===activeId&&b.status==='reading')||null;
 const last=books.find(b=>b.id===lastCompletedId&&b.status==='done')||books.filter(b=>b.status==='done').sort((a,b)=>b.updatedAt-a.updatedAt)[0]||null;
 return Object.freeze({version:1,books:Object.freeze(books),activeId:active?.id||null,lastCompletedId:last?.id||null,collectionLabel:str(raw.collectionLabel)||'Minha biblioteca',sync:['unverified','local','synced','offline','error'].includes(raw.sync)?raw.sync:'unverified'});
}
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ordinal=n=>n<=3999?[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,k])=>{while(n>=v){s+=k;n-=v}return s},''):String(n);
const choose=s=>s.books.find(b=>b.id===s.activeId)||s.books.find(b=>b.id===s.lastCompletedId)||null;
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function search(s,{query='',filter='all',collection='all',sort='order'}={}){
 const q=fold(query);return s.books.filter(b=>(filter==='all'||b.status===filter)&&(collection==='all'||(b.seriesId||b.series)===collection)&&fold(b.title+' '+b.author).includes(q)).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='recent'?b.updatedAt-a.updatedAt:a.series.localeCompare(b.series)||a.order-b.order);
}
root.HSInterface=Object.freeze({normalize,escape,ordinal,choose,search});
})(globalThis);
