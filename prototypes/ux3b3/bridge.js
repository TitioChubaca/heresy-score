/* UX3B3: opt-in passive overlay; no storage, engine commands or transport. */
(function(root){
'use strict';
function mount({readState,registry,host=document.body}){
 const button=document.createElement('button');button.type='button';button.id='hsUx3b3Toggle';button.textContent='Nova Home (experimental)';
 const panel=document.createElement('div');panel.id='hsUx3b3Panel';panel.hidden=true;panel.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#15181c;display:none;flex-direction:column';
 const back=document.createElement('button');back.type='button';back.textContent='Voltar à interface anterior';back.style.cssText='padding:12px;background:#20252b;color:white;border:1px solid #72808e;flex:none';
 const frame=document.createElement('iframe');frame.title='Home e Biblioteca somente leitura';frame.setAttribute('sandbox','allow-scripts');frame.style.cssText='width:100%;flex:1;border:0;min-height:0';
 panel.append(back,frame);host.append(panel);const nav=document.getElementById('navMenu');(nav||host).append(button);
 let open=false,priorFocus=null;
 const projection=()=>root.HSBookCompatibility.project({state:readState(),registry}).snapshot;
 function send(){if(open&&frame.contentWindow)frame.contentWindow.postMessage({type:'hs-ux3b3-snapshot',snapshot:projection()},'*')}
 function close(){if(!open)return;open=false;panel.hidden=true;panel.style.display='none';frame.removeAttribute('src');priorFocus?.focus()}
 function show(){if(open)return;try{projection()}catch{return}priorFocus=document.activeElement;open=true;panel.hidden=false;panel.style.display='flex';frame.src='./prototypes/ux3b3/view.html';back.focus()}
 button.onclick=show;back.onclick=close;
 root.addEventListener('message',e=>{if(open&&e.source===frame.contentWindow&&e.data?.type==='hs-ux3b3-ready')send()});
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'&&document.activeElement!==frame)close()});
 return Object.freeze({show,close,isOpen:()=>open});
}
root.HSUX3B3=Object.freeze({mount});
})(window);
