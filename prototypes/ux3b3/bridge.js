/* UX3B3: opt-in passive overlay; no storage, engine commands or transport. */
(function(root){
'use strict';
function mount({readState,registry,host=document.body}){
 const button=document.createElement('button');button.type='button';button.id='hsUx3b3Toggle';button.textContent='Nova Home (experimental)';
 const panel=document.createElement('div');panel.id='hsUx3b3Panel';panel.hidden=true;panel.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#15181c;display:none;flex-direction:column';
 const back=document.createElement('button');back.type='button';back.textContent='Voltar à interface anterior';back.style.cssText='padding:12px;background:#20252b;color:white;border:1px solid #72808e;flex:none';
 const frame=document.createElement('iframe');frame.title='Home e Biblioteca somente leitura';frame.setAttribute('sandbox','allow-scripts');frame.style.cssText='width:100%;flex:1;border:0;min-height:0';
 panel.append(back,frame);host.append(panel);const nav=document.getElementById('navMenu');(nav||host).append(button);
 let open=false,priorFocus=null,ready=false,timer=null,last='',generation=0,timeout=null;
 const projection=()=>root.HSBookCompatibility.project({state:readState(),registry}).snapshot;
 function send(){if(!open||!ready)return;try{const snapshot=projection(),serialized=JSON.stringify(snapshot);if(serialized!==last){last=serialized;frame.contentWindow.postMessage({type:'hs-ux3b3-snapshot',generation,snapshot},'*')}}catch{close();button.textContent='Nova Home (indisponível)'}}
 function close(){if(!open)return;open=false;ready=false;clearInterval(timer);clearTimeout(timeout);last='';panel.hidden=true;panel.style.display='none';frame.src='about:blank';priorFocus?.focus()}
 function show(){if(open)return;try{projection()}catch{return}priorFocus=document.activeElement;open=true;panel.hidden=false;panel.style.display='flex';generation++;frame.src='./prototypes/ux3b3/view.html#'+generation;timeout=setTimeout(()=>{if(!ready)close()},5000);back.focus()}
 button.onclick=show;back.onclick=close;
 root.addEventListener('message',e=>{if(open&&!ready&&e.source===frame.contentWindow&&e.origin==='null'&&e.data?.type==='hs-ux3b3-ready'&&e.data.generation===generation){ready=true;clearTimeout(timeout);send();timer=setInterval(send,500)}});
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'&&document.activeElement!==frame)close()});
 return Object.freeze({show,close,isOpen:()=>open});
}
root.HSUX3B3=Object.freeze({mount});
})(window);
