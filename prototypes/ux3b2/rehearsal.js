/* Synthetic state producer. No storage, transport, user data or editorial source. */
(function(root){
'use strict';
const B=root.HSBooks,R=root.HSBookRegistry,E=root.HSReadingEngine;
const T=1700000000000;
function build(scenario='reading'){
 const state=B.migrate({activeBookSlug:B.IV,books:{},spotify:{chapterRuntime:{}},cloud:{}});
 const complete=(slug,n)=>{B.switchBook(state,slug);for(let i=1;i<=n;i++){E.start(state,R,i,false,T+i*120000);E.finish(state,T+i*120000+60000)}B.persistActive(state)};
 complete(B.IV,17);
 complete(B.V,3);
 if(scenario==='reading'){complete(B.VI,10);E.start(state,R,11,true,T+9000000);B.persistActive(state)}
 else if(scenario==='done'){complete(B.VI,25)}
 else if(scenario==='historical'){B.switchBook(state,B.V);B.persistActive(state)}
 else if(scenario==='new'){B.switchBook(state,B.VI);B.persistActive(state)}
 const historicalByBook={[B.V]:true};
 const archiveByBook={[B.VI]:[
 {id:'example-person',name:'Personagem fictício A',kind:'people',unlock:1},
 {id:'example-place',name:'Lugar fictício A',kind:'world',unlock:2},
 {id:'sealed-person',name:'SYNTH_BLOCKED_PERSON',kind:'people',unlock:26},
 {id:'sealed-place',name:'SYNTH_BLOCKED_PLACE',kind:'world',unlock:26}
 ]};
 const capabilitiesByBook={[B.VI]:{archive:true,history:true},[B.IV]:{history:true},[B.V]:{history:true}};
 const catalog=R.list().map(b=>({...b,number:b.order,series:R.series(b.seriesId).title,universeId:R.series(b.seriesId).universeId,artApproved:false}));
 const before=JSON.stringify(state);
 const result=root.HSBookCompatibility.project({state,registry:R,catalog,historicalByBook,archiveByBook,capabilitiesByBook});
 if(JSON.stringify(state)!==before)throw Error('Projection mutated engine state');
 return result;
}
root.HSRehearsal=Object.freeze({build});
})(globalThis);
