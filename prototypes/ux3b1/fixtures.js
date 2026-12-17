'use strict';
(function(root){
const known=[['i','Horus Rising','Dan Abnett','#302d29','#84735a'],['ii','False Gods','Graham McNeill','#3e2926','#936044'],['iii','Galaxy in Flames','Ben Counter','#482a21','#b76c36'],['iv','The Flight of the Eisenstein','James Swallow','#353a2c','#8a9162'],['v','Fulgrim','Graham McNeill','#3b2947','#8e648a'],['vi','Descent of Angels','Mitchel Scanlon','#192d25','#678375']];
const caps={music:true,history:true,archive:true,reading:true};
function fixture(scenario='done',startedId=null){
 const books=known.map(([id,title,author,c1,c2],i)=>({id,title,author,series:'Horus Heresy',seriesId:'horus-heresy',themeId:'warhammer-30k',order:i+1,status:'done',progress:100,updatedAt:i+1,colors:[c1,c2],imperialNumeral:true,art:id==='v'?'fulgrim':id==='vi'?'caliban':null,artApproved:true,capabilities:caps,...(id==='vi'?{totalUnits:25,completedUnits:25,archive:[{id:'zahariel',name:'Zahariel',kind:'people',caption:'Personagem conhecido',tile:'zahariel',unlocked:true,artApproved:true},{id:'nemiel',name:'Nemiel',kind:'people',caption:'Personagem conhecido',tile:'nemiel',unlocked:true,artApproved:true},{id:'caliban',name:'Caliban',kind:'world',caption:'Local conhecido',tile:'caliban',unlocked:true,artApproved:true}]}:{})}));
 const fictional={id:'demo',title:'O Atlas das Estrelas',author:'Autor fictício',series:'Coleção demonstração',seriesId:'demo-collection',themeId:'neutral',order:1,status:'new',progress:0,totalUnits:10,completedUnits:0,colors:['#243747','#527b9b'],capabilities:caps};
 books.push(fictional);
 if(scenario==='large')for(let i=1;i<=300;i++)books.push({id:'fiction-'+i,title:'Volume fictício '+String(i).padStart(3,'0'),author:'Autor fictício '+(i%7+1),series:'Série fictícia '+(Math.floor((i-1)/100)+1),order:(i-1)%100+1,status:'new',progress:0,colors:['#253544','#52687b'],capabilities:caps});
 if(scenario==='historical'){books[5].historical=true;books[5].progress=null;books[5].completedUnits=3;books[5].archive=[];}
 const activeId=startedId||(scenario==='reading'?'demo':null);
 const active=books.find(b=>b.id===activeId&&b.status==='new');
 if(active){active.status='reading';active.progress=startedId?0:40;active.totalUnits=10;active.completedUnits=startedId?0:4;active.currentUnit=startedId?'Unidade 1':'Unidade 5'}
 return {version:1,collectionLabel:'Horus Heresy · Biblioteca',sync:'unverified',books:scenario==='empty'?[]:books,activeId:active?.id,lastCompletedId:'vi'};
}
root.HSDemo=Object.freeze({fixture});
})(globalThis);
