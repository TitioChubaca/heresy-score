// Read-only comparison. Never project unknown credentials or narrative into the UI.
// Legacy records outside the exact local schema stay in their original file.
function compareBackup(text,profile){
 if(typeof text!=="string"||text.length>2000000)throw Error("size");
 const raw=JSON.parse(text),legacy=raw?.exportVersion==="reading-backup-v2"&&raw.schemaVersion===4;
 const incoming=legacy?raw:HSLegionLocal.parse(text).reading;
 if(!incoming.books||Array.isArray(incoming.books)||typeof incoming.books!=="object")throw Error("books");
 let missing=0,occupied=0,sessions=0;
 for(const [slug,b] of Object.entries(incoming.books)){
  const meta=window.HSBookRegistry.get(slug);
  if(!meta||!b?.done||typeof b.done!=="object"||Array.isArray(b.done))throw Error("book");
  if(b.active)sessions++;
  for(const [n,record] of Object.entries(b.done)){
   if(!/^[1-9][0-9]*$/.test(n)||!window.HSBookRegistry.unit(slug,+n)||!record||typeof record!=="object"||Array.isArray(record))throw Error("unit");
   const local=profile?.reading.books[slug];
   if(local?.done[n]||local?.pendingReopens?.[n]||local?.active?.chapter===+n)occupied++;
   else missing++;
  }
 }
 return {legacy,missing,occupied,sessions};
}
function reviewBackup(input,msg,restore,recover){
 recover.disabled=true;
 input.disabled=false;restore.disabled=true;
 input.onchange=async()=>{
  restore.disabled=recover.disabled=true;
  const file=input.files[0];if(!file||file.size>2000000){msg.textContent="Arquivo ausente ou grande demais.";return}
  try{
   const text=await file.text();
   if(input.files[0]!==file)return;
   const profile=reader.hasStorage()?HSLegionLocal.parse(reader.exportBackup()):null;
   const report=compareBackup(text,profile);
   restore.disabled=report.legacy||!reader.canRestore();
   const same=!report.legacy&&profile&&profile.id===HSLegionLocal.parse(text).id;
   recover.disabled=!(same&&report.missing&&!profile.reading.active&&reader.available());
   recover.onclick=async()=>{
    if(input.files[0]!==file||recover.disabled||!confirm("Adicionar "+report.missing+" conclusões ausentes deste perfil? Sessões, vínculos e registros atuais serão mantidos."))return;
    recover.disabled=true;
    try{
     const added=await reader.recoverMissing(text);
     msg.textContent=(added===1?"1 conclusão recuperada":added+" conclusões recuperadas")+". Perfil atualizado.";
     noteDraft=undefined;
     const updated=reader.snapshot();snapshot=safe(updated.snapshot);flow=safeFlow(updated.flow,snapshot);
    }catch{msg.textContent="Recuperação não confirmada. Recarregue e confira o perfil."}
   };
   msg.textContent=(report.legacy?"Legado v4 · conferência sem importação. ":"Archivum · ")+
    report.missing+" registros ausentes, "+report.occupied+" unidades ocupadas, "+report.sessions+" sessões em andamento. "+
    (!recover.disabled?"Mesmo perfil. É possível adicionar conclusões ausentes.":restore.disabled?"Somente conferência.":"Destino vazio. Confira antes de restaurar.");
  }catch{msg.textContent="Backup inválido ou incompatível. Nenhuma alteração feita."}
 };
}
