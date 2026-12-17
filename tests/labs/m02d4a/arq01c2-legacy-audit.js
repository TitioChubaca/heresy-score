"use strict";
// Exercise actual legacy handlers in a VM, with neutral DOM and no editorials, network or persistent storage.
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const script=n=>fs.readFileSync(path.join(__dirname,"../../../scripts",n+".js"),"utf8");
module.exports=async function audit(w){
 const nodes=[],trace=[],gate=w.HSArqCutover.gate({current:()=>true,reading:()=>{throw Error("unexpected reading")},sync:()=>{throw Error("unexpected sync")}});
 const denied=name=>{trace.push(name);return false};
 function el(tag){const x={tag,children:[],style:{},hidden:false,open:false,append(...v){this.children.push(...v)},after(...v){this.append(...v)},querySelector(){return el("slot")},setAttribute(){},showModal(){this.open=true},close(){this.open=false}};nodes.push(x);return x}
 const ids={now:el("now"),finishBtn:el("finish"),feedbackDialog:el("feedback")},state={activeBookSlug:"flight-of-the-eisenstein",active:{chapter:2,startedAt:1000,sceneMarkers:[]},done:{1:{minutes:5,notes:"synthetic"}}};
 const initial=JSON.stringify(state),doc={body:el("body"),getElementById:n=>ids[n]??null,querySelector:()=>el("panel"),querySelectorAll:()=>[],createElement:el};
 const ctx={document:doc,state,window:null,HSReadingEngine:w.HSReadingEngine,HSBooks:w.HSBooks,render(){},renderLogs(){},openLog(){},debriefText(){return ""},elapsed:()=>1000,target:1,tryReading:()=>denied("tryReading"),afterSaved:()=>denied("afterSaved"),applyView:()=>denied("applyView"),toast(){},fetch:()=>{throw Error("network forbidden")},localStorage:{setItem:()=>{throw Error("storage forbidden")}},Date};ctx.window=ctx;
 ids.finishBtn.onclick=()=>denied("originalFinish");
 vm.createContext(ctx);vm.runInContext(script("reading-recovery"),ctx,{timeout:1000});vm.runInContext(script("scene-transition-markers"),ctx,{timeout:1000});
 ids.finishBtn.onclick();const finishDlg=nodes.find(x=>x.id==="hsConfirmFinish");finishDlg.children[2].children[1].onclick();assert(trace.includes("originalFinish"));
 const marker=nodes.find(x=>x.tag==="button"&&String(x.textContent).includes("música calma"));assert(marker);marker.onclick();assert(trace.includes("tryReading"));
 // Stale confirmation must not invoke original callback after session identity changes.
 const before=trace.length;ids.finishBtn.onclick();state.active.startedAt=2000;finishDlg.children[2].children[1].onclick();assert.equal(trace.length,before);state.active.startedAt=1000;
 state.active=null;ctx.HSReadingRecovery.offerReopen(1);const reopenDlg=nodes.find(x=>x.id==="hsConfirmReopen");reopenDlg.children[2].children[1].onclick();assert.equal(trace.filter(x=>x==="tryReading").length,2);state.active=JSON.parse(initial).active;
 assert.equal(JSON.stringify(state),initial);for(const name of ["tryReading","cloudPushChapter","cloudSyncAll","save","originalFinish","afterSaved"])assert.equal((await gate(name)).code,"legacy-writer-blocked");
 console.log("C2 PASS actual legacy recovery/marker handlers, wrapper and stale dialog; denied writer stubs; no state/network mutation");
};
