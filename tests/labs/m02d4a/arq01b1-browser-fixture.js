/* Browser fixture: same coordinator, actual Web Locks/localStorage, no product UI. */
(function(){
 const W=window,B=W.HSBooks,R=W.HSBookRegistry,P=W.HSPersistence,E=W.HSReadingEngine;
 const book="flight-of-the-eisenstein",key="arq-reading-synthetic-a",journal="arq-journal-synthetic-a";
 W.openArqDevice=function(token){
  const state=P.load(localStorage,key,{activeBookSlug:book},B);
  let baseline=localStorage.getItem(key);
  const current=()=>localStorage.getItem(key)===baseline;
  const commit=fn=>{if(!current())throw Error("stale");const r=P.transact(localStorage,key,state,B,fn);baseline=localStorage.getItem(key);return r};
  const transport=async({operation,payload,signal})=>{const r=await fetch("/sync",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({operation,payload}),signal,redirect:"error"});return {status:r.status,data:await r.json()}};
  const a=W.HSConsolidatedSync.create({storage:localStorage,storageKey:journal,lock:(name,fn)=>navigator.locks.request(name,fn),transport,state,registry:R,persistence:P,commit,isLocalCurrent:current,owner:()=>W.HSArqContracts.identity("synthetic-a").readerId,protocol:2,newOperationId:()=>crypto.randomUUID(),timeoutMs:5000});
  W.arqDevice=Object.freeze({push:()=>a.push(12,null),verify:()=>a.verify(12),record:()=>state.done[12],pending:()=>JSON.parse(localStorage.getItem(journal)||"{}").pending,log:()=>commit(d=>{E.start(d,R,12,false,1000000);E.finish(d,1300000);d.done[12].notes="browser synthetic"})});
 };
})();
