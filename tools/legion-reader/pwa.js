"use strict";
(async()=>{
 const version=Number("__VERSION__"),initialController=navigator.serviceWorker?.controller,bar=document.createElement("details");bar.className="pwa-status";
 if(location.search==="?rollback=1")history.replaceState(null,"","/index.html");
 if(Number(document.body.dataset.generation)!==version){
  document.getElementById("main").textContent="Versões incompatíveis. Feche esta aba antes de continuar.";
  document.querySelector(".nav")?.remove();
  return;
 }
 const summary=document.createElement("summary");
 summary.textContent="Configurações · Archivum v0.20";
 const label=document.createElement("p");label.textContent="Instalação local · geração "+version;
 bar.append(summary,label);document.querySelector("header").after(bar);
 const controls=document.createElement("div");controls.className="pwa-controls";bar.append(controls);
 const versionText=document.createElement("p");
 versionText.textContent="Heresy Score · Archivum v0.20 · edição integrada · dados locais neste navegador";
 bar.insertBefore(versionText,controls);
 const add=(name,fn)=>{const b=document.createElement("button");b.textContent=name;b.onclick=fn;controls.append(b);return b};
 try{
  if(!("serviceWorker" in navigator))throw Error("worker");
  const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
  await navigator.serviceWorker.ready;
  add("Verificar atualização",async()=>{try{await registration.update();label.textContent="Verificação concluída; recarregue após ativação."}catch{label.textContent="Atualização indisponível; estado local preservado."}});
  add("Recarregar",()=>location.reload());
  if(version===2)add("Retornar à geração 1",async event=>{
   if(!confirm("Salve suas notas antes de continuar. Voltar à geração anterior e recarregar?"))return;
   const button=event.currentTarget;
   button.disabled=true;
   const channel=new MessageChannel();
   let timer;
   try{
    const selected=await new Promise((resolve,reject)=>{
     timer=setTimeout(reject,15000);
     channel.port1.onmessage=e=>resolve(e.data?.selected);
     navigator.serviceWorker.controller.postMessage({type:"rollback"},[channel.port2]);
    });
    if(selected!==1)throw Error("cache");
    location.replace("/index.html?rollback=1");
   }catch{button.disabled=false;label.textContent="Retorno não confirmado. Registros preservados."}
   finally{clearTimeout(timer);channel.port1.close()}
  });
  if(!initialController)label.textContent="Disponível offline · geração "+version;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{label.textContent=initialController?"Aplicativo atualizado. Recarregue quando terminar a ação atual.":"Disponível offline · geração "+version});
 }catch{label.textContent="Instalação offline indisponível. Use o perfil local e faça backup."}
})();
