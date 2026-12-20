"use strict";
(async()=>{
 const version=Number("__VERSION__"),bar=document.createElement("section");bar.className="pwa-status";
 const label=document.createElement("span");label.textContent="Instalação local · geração "+version;bar.append(label);document.querySelector("header").after(bar);
 const add=(name,fn)=>{const b=document.createElement("button");b.textContent=name;b.onclick=fn;bar.append(b);return b};
 try{
  if(!("serviceWorker" in navigator))throw Error("worker");
  const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
  await navigator.serviceWorker.ready;
  add("Verificar atualização",async()=>{try{await registration.update();label.textContent="Verificação concluída; recarregue após ativação."}catch{label.textContent="Atualização indisponível; estado local preservado."}});
  add("Recarregar",()=>location.reload());
  if(version===2)add("Retornar à geração 1",()=>{if(confirm("Retornar ao shell local anterior, sem alterar seus registros?")){navigator.serviceWorker.controller?.postMessage({type:"rollback"});label.textContent="Retorno solicitado. Recarregue após confirmação do cache."}});
  navigator.serviceWorker.addEventListener("controllerchange",()=>{label.textContent="Shell atualizado. Recarregue quando terminar a ação atual."});
 }catch{label.textContent="Instalação offline indisponível. Use o perfil local e faça backup."}
})();
