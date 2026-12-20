"use strict";
(async()=>{
 const version=Number("__VERSION__"),initialController=navigator.serviceWorker?.controller,bar=document.createElement("details");bar.className="pwa-status";
 const label=document.createElement("summary");label.textContent="Instalação local · geração "+version;bar.append(label);document.querySelector("header").after(bar);
 const controls=document.createElement("div");controls.className="pwa-controls";bar.append(controls);
 const add=(name,fn)=>{const b=document.createElement("button");b.textContent=name;b.onclick=fn;controls.append(b);return b};
 try{
  if(!("serviceWorker" in navigator))throw Error("worker");
  const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
  await navigator.serviceWorker.ready;
  add("Verificar atualização",async()=>{try{await registration.update();label.textContent="Verificação concluída; recarregue após ativação."}catch{label.textContent="Atualização indisponível; estado local preservado."}});
  add("Recarregar",()=>location.reload());
  if(version===2)add("Retornar à geração 1",()=>{if(confirm("Retornar ao shell local anterior, sem alterar seus registros?")){navigator.serviceWorker.controller?.postMessage({type:"rollback"});label.textContent="Retorno solicitado. Recarregue após confirmação do cache."}});
  if(!initialController)label.textContent="Shell disponível offline · geração "+version;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{label.textContent=initialController?"Shell atualizado. Recarregue quando terminar a ação atual.":"Shell disponível offline · geração "+version});
 }catch{label.textContent="Instalação offline indisponível. Use o perfil local e faça backup."}
})();
