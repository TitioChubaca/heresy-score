"use strict";
// Composes the existing C4 reader/view and scoped writer. No authenticated gateway or legacy shell.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm"),assert=require("node:assert/strict");
const repo=path.resolve(__dirname,"../.."),lab="tests/labs/m02d4a/",local="tools/legion-reader/";
const read=p=>fs.readFileSync(path.join(repo,p),"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
function replace(s,a,b){assert.equal(s.split(a).length,2,"source anchor drift: "+a.slice(0,85));return s.replace(a,b)}
function between(s,a,b,value=""){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,"source slice drift: "+a);return s.slice(0,i)+value+s.slice(j)}
function domain(){
 const mods=["book-registry","legion-registry","book-state","local-persistence","reading-engine","sync-conflict-recovery"].map(n=>read("scripts/"+n+".js"));
 mods[2]=replace(mods[2],'const defaults=new Map([[IV,"completed"],[V,"completed"],[VI,"not-started"]]);','const defaults=new Map();');
 mods[2]=replace(mods[2],'if(!b.rating)b.rating={value:3,max:5,unit:"Dreadnoughts",source:"reader-confirmed 2026-11-20"};','');
 mods[3]=replace(mods[3],'cloud:JSON.stringify([s.cloud?.token,s.cloud?.url,s.cloud?.anonKey,s.cloud?.enabled]),','cloud:"disabled",');
 mods[3]=replace(mods[3],'spotify:JSON.stringify([s.spotify?.clientId,s.spotify?.refreshToken,!!s.spotify?.accessToken])','spotify:"disabled"');
 // Use only the D1 record validator, not its transport or legacy sync journal.
 mods[5]=between(mods[5],"function row(","root.HSSyncRecovery=");
 mods[5]=replace(mods[5],"{create,record,row,journal}","{record}");
 let w=read(lab+"arq01b3-policy.js");
 w=between(w,"function migrateV1(","root.HSArqLabPolicy=");
 w=replace(w,"{createWriter,migrateV1}","{createWriter}");
 w=replace(w,'["start","pause","resume","finish","reopen","cancel","switchBook","log"]','["start","pause","resume","finish","switchBook","note","bookmark","scene","mark","reopen","cancel"]');
 w=replace(w,"const now=scope?Date.now():null;","const now=Date.now();");
 w=between(w,'    else if(command==="log")','    else if(command==="start")');
 // No remote receipts exist in the strictly local profile.
 w=between(w,'   if(["finish","cancel"].includes(command)',"   const E=");
 w=between(w,'    else if(command==="reopen")','    else if(command==="pause")');
 w=between(w,'    else if(command==="finish")','   });','    else localAction(d,command,args,now,E);\n');
 w=read(local+"local-actions.js")+"\n"+w;
 for(const n of [1000000,1060000,1120000])w=replace(w,"now??"+n,"now");
 w=replace(w,"run:(command,...args)=>run(null,command,...args),","");
 w=replace(w,'["switchBook","start","pause","resume","finish"]','["switchBook","start","pause","resume","finish","note","bookmark","scene","mark","reopen","cancel"]');
 w=w.replace("ARQ01B3: laboratory policy.","Scoped reading policy.").replaceAll("HSArqLabPolicy","HSReadingPolicy");
 let g=read(lab+"arq01c2-cutover.js");
 g=between(g,"const stable=","function gate(");
 g=replace(g,'["start","pause","resume","finish","cancel","reopen","switchBook","log"]','["start","pause","resume","finish","switchBook","note","bookmark","scene","mark","reopen","cancel"]');
 g=replace(g,'!reads.has(command)&&!["push","verify","pull"].includes(command)','!reads.has(command)');
 g=replace(g,"{preview,stageRecovery,gate}","{gate}");
 return mods.join("\n")+"\n"+w+"\n"+g+"\n"+read(local+"local-profile.js");
}
function view(){
 const w={};vm.runInNewContext(domain(),{window:w});
 const scores=require("./catalog").project(w.HSBookRegistry,JSON.parse(read(local+"catalog.json")));
 const legacy=read("scripts/spotify-chapter-resume.js");
 const locate=legacy.slice(legacy.indexOf("function locate("),legacy.indexOf("async function restore("));
 assert(locate.startsWith("function locate(")&&locate.trimEnd().endsWith("}"));

 let v=read(lab+"arq01b2-view.js");
 v=replace(v,'const $=id=>document.getElementById(id),nonce=document.querySelector(\'meta[name="arq-nonce"]\')?.content||location.hash.slice(1),origin=document.querySelector(\'meta[name="arq-parent"]\')?.content||new URL(document.referrer).origin;', 'const $=id=>document.getElementById(id); const reader=HSLegionLocal.create({storage:localStorage,locks:navigator.locks,uuid:()=>crypto.randomUUID()});');
 v=replace(v,'"sync","verify"]);','"note","bookmark","scene","mark","cancel","reopen"]);');
 v=replace(v,'mode="covers",query=""','mode=preferredView(),query=""');
 v=replace(v,'info.append(stats);','if(hero)info.append(stats);');
 v=replace(v,'el("small","eyebrow","HORUS HERESY")','el("small","eyebrow",b.seriesId==="horus-heresy"?"HORUS HERESY":b.series)');
 v=replace(v,'c.append(cover);','c.dataset.volume=b.order;c.append(cover);');
 v=replace(v,'info.append(open)','open.setAttribute("aria-description",b.title);info.append(open);if(!open.disabled){cover.onclick=()=>open.click();cover.classList.add("accessible-cover")}');
 v=replace(v,'if(b.id===flow.book){page="reading";','scrollTo(0,0);if(b.id===flow.book){page="reading";');
 v=between(v,' else{const tools=el("div","toolbar")','addEventListener("message"', ' else{libraryView(m)}\n}\n');
 v=between(v,"function request(","function button(",`async function request(command,book=flow?.book,unit=flow?.unit,note,intensity){
 if(pendingObservation)await pendingObservation;
 if(!flow||flow.busy||!flow.commands.includes(command))return;
 if(player.isBusy()&&coupled&&["start","resume"].includes(command))return announce("Aguarde a resposta do player.");
 if(["selectUnit","selectBook","reopen"].includes(command)&&!await saveEditor())return false;
 if(command==="finish"&&!confirm("Concluir esta unidade e registrar o tempo?"))return;
 if(command==="cancel"&&!confirm("Cancelar a sessão? O tempo ficará no backup. Uma conclusão reaberta será restaurada."))return;
 if(["pause","resume","finish","cancel"].includes(command))note=document.querySelector('[aria-label="Notas em andamento"]')?.value;
 if(["bookmark","scene","mark"].includes(command))intensity=document.querySelector('[aria-label="Notas em andamento"]')?.value;
 const t=reader.token();flow={...flow,busy:true,commands:[],status:"working"};render();
 const ok=await reader.command(command,book,unit,t,note,intensity);
 if(ok&&["selectBook","selectUnit"].includes(command))musicAfter(command);
 refresh();
 if(ok&&!["selectBook","selectUnit"].includes(command))musicAfter(command);
 if(ok&&["start","resume","pause","selectUnit"].includes(command))scrollTo(0,0);
 if(ok&&command==="finish")document.querySelector(".feedback-form")?.scrollIntoView();
 if(ok&&command==="note")document.querySelector(".save-state")?.replaceChildren("Salvo neste dispositivo.");
 if(ok&&["selectUnit","selectBook","start","resume","finish","note","reopen","cancel","pause"].includes(command))rememberUnit();
 if(ok&&command==="bookmark")announce("Ponto musical salvo nesta sessão.");
 if(ok&&command==="scene")announce("Transição registrada.");
 if(ok&&command==="mark")announce("Avaliação da faixa salva nesta sessão.");
 return ok;
}
`);
 v=replace(v,"info.append(bar);",`info.append(bar);
 const stat=reader.stats(b.id);
 if(hero&&!stat.chapter)info.append(el("strong","book-session",flow.units.find(x=>x.id===flow.unit)?.label));
 if(stat.latest)info.append(el("p","book-time muted","Tempo concluído · "+formatTime(stat.total)+" · Último registro em "+new Date(stat.latest).toLocaleDateString("pt-BR")));
 if(stat.chapter)info.append(el("strong","book-session",(stat.paused?"Pausada":"Em leitura")+" · "+flow.units.find(x=>x.index===stat.chapter)?.label));`);
 v=replace(v,'el("span","volume",HSInterface.ordinal(b.order))','numeral(b.order)');
 v=replace(v,'["Sincronização",b.confirmed===null?"Não confirmada":b.confirmed+(b.confirmed===1?" registro confirmado":" registros confirmados")],["Narrativa",b.prefix+(b.prefix===1?" unidade autorizada":" unidades autorizadas")],["Música",b.prepared===null?"Não preparada":"Preparação autorizada · unidade "+b.prepared]', '["Sincronização","Somente local"],["Acervo",b.id==="legion"?"Fichas pessoais":"Por progresso"],["Música","Spotify por unidade"]');
 v=replace(v,'info.append(el("p","muted",summary?.pending===null?"Diário não verificado":(summary?.pending??0)+" pendências · "+(summary?.conflicts??0)+" conflitos"));','');
 v=replace(v,'"ARQ01C3 — FLUXO SINTÉTICO"','"ARCHIVUM · LEITURA"');
 v=replace(v,'"Exercício de leitura fictício. Nenhum texto do livro ou curadoria é apresentado."','flow.session?"O relógio continua fora do app até você pausar.":"Escolha uma unidade para ler ou ouvir."');
 v=replace(v,'flow.connection==="offline"?"Offline — leitura local":flow.connection==="online"?"Conexão verificada na última consulta":"Sessão sem credencial de sincronização"','"Perfil local isolado · sem sincronização remota"');
 v=replace(v,'panel.append(el("p","muted","Local: "+b.completedUnits+" / "+b.totalUnits+" · Confirmados pelo servidor: "+(b.confirmed===null?"não verificados":b.confirmed)));', 'panel.append(el("small","muted",b.completedUnits+" de "+b.totalUnits+" concluídas · somente neste dispositivo"));');
 v=replace(v,'panel.append(el("p","muted","Narrativa: "+(u.narrative?"autorizada":"bloqueada")+" · Música: "+(u.music?"preparação autorizada":"bloqueada")));','');
 v=between(v," if(flow.session){const secs="," const row=", ' if(flow.session){panel.append(el("p","session-status",(flow.session.paused?"Pausada":"Em leitura")+" · "+formatTime(flow.session.elapsedMs)));}\n');
 v=replace(v,',["sync","Sincronizar registro"],["verify","Verificar recibo"]','');
 v=replace(v,'flow.commands.includes(name)||flow.busy&&["start","pause","resume","finish"].includes(name)','flow.commands.includes(name)');
 v=replace(v,'panel.append(feedback);m.append(panel);','if(flow.commands.includes("cancel"))panel.append(button("Cancelar sessão","cancel"));panel.append(feedback);soundtrack(panel,b.id,u.id);m.append(panel);archivePanel(m);editorialPanel(m);localHistory(m);readingTools(m,b,u);');
 v=replace(v,'const m=$("main");m.replaceChildren();','const m=$("main");m.replaceChildren();if(snapshot)statusBanner(m);');
 v=replace(v,'if(page==="reading"&&flow){reading(m);return}', '$("reader").setAttribute("aria-current",page==="reading"?"page":"false");if(page==="reading"&&flow){reading(m);return}if(page==="backup"){backupPage(m);return}');
 v=replace(v,'flow?"ARQ01C3 — LABORATÓRIO FUNCIONAL":"ARQ01B2 · SOMENTE LEITURA"','"ARCHIVUM"');
 v=replace(v,'flow?"Progresso local e confirmação permanecem independentes.":"Progresso local, confirmação e autorização são estados independentes. Nenhum comando operacional conectado."','"Suas leituras ficam neste aparelho. Exporte um backup regularmente."');
 v=between(v,'addEventListener("message"','$("home").onclick');
 v=replace(v,'parent.postMessage({type:"arq-ready",nonce},origin);',`$("backup").onclick=()=>{page="backup";render()};
addEventListener("storage",e=>{if(e.key===HSLegionLocal.KEY||e.key===null)refresh()});
setInterval(()=>{document.querySelector(".music-position")?.update();const node=document.querySelector(".session-status");if(node&&flow?.session)node.textContent=(flow.session.paused?"Pausada":"Em leitura")+" · "+formatTime(reader.elapsed())},250);
function numeral(n){if(![4,5,6,7].includes(n))return el("strong","volume",HSInterface.ordinal(n));const img=el("img","numeral");img.src="/numeral-"+n+".png";img.alt=HSInterface.ordinal(n);return img}
$("reader").onclick=()=>{page="reading";render()};
setupPilot();`);
 v=replace(v,'panel.append(sel,el("h2","",u.label),el("p","flow-state",labels[u.status]));','if(flow.session)panel.append(el("h2","",u.label));else{chapterPicker(panel,sel,b,u);deck(panel,b.id,u)}');
 v=replace(v,'panel.append(el("p","muted","Perfil local isolado · sem sincronização remota"));','');
 v=replace(v,'panel.append(feedback);soundtrack','if(feedback.textContent&&flow.status!=="ok")panel.append(feedback);soundtrack');
 v=replace(v,'x.label+" · "+labels[x.status]', 'x.label+(x.status==="local"?" · Lido":scoreFor(b.id,x.id)?" · Spotify":"")');
 v=replace(v,'if(active)m.append(card(active,true))','if(active){m.append(card(active,true));quickChapters(m)}musicShelf(m)');
 v=replace(v,'$("theme").onchange=()=>{','$("theme").onchange=()=>{localStorage.setItem("hs-archivum-020-theme",$("theme").value);');
 v=replace(v,'document.documentElement.dataset.theme=HSThemes.resolve(b,prefs);','prefs[HSThemes.collectionKey(b)]=localStorage.getItem("hs-archivum-020-theme");document.documentElement.dataset.theme=HSThemes.resolve(b,prefs);$("backup").setAttribute("aria-current",page==="backup"?"page":"false");');
 const services=["scripts/spotify-read-adapter.js","scripts/integration-contracts.js",local+"player.js",local+"music-ui.js",local+"archive-ui.js",local+"backup-review.js"];
 const loadService=file=>file==="scripts/integration-contracts.js"?
  replace(read(file),'play:"write",pause:"write"','play:"write",seek:"write",pause:"write"'):read(file);
 return services.map(loadService).join("\n")+"\n"+"const scores="+JSON.stringify(scores)+";\n"+locate+read(local+"music-view.js")+"\n"+read(local+"ui-adapter.js")+"\n"+read(local+"pilot.js")+"\n"+read(local+"collection.js")+"\n"+read(local+"review.js")+"\n"+v;
}
const assets={
 "icon-192.png":"assets/ui/icons/app-icon-192.png","icon-512.png":"assets/ui/icons/app-icon-512.png",
 "icon-maskable-512.png":"assets/ui/icons/app-icon-maskable-512.png","aquila.png":"assets/ui/symbols/aquila.png",
 ...Object.fromEntries([4,5,6,7].map(n=>["numeral-"+n+".png","assets/ui/numerals/"+n+".png"]))
};
// RGBA/RGB original art pixels; strip all ancillary PNG chunks (authoring metadata, dates, profiles).
function png(file){const b=fs.readFileSync(path.join(repo,file));assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");let i=8,parts=[b.subarray(0,8)];while(i<b.length){const n=b.readUInt32BE(i),t=b.toString("ascii",i+4,i+8);assert(i+12+n<=b.length);if(["IHDR","IDAT","IEND"].includes(t))parts.push(b.subarray(i,i+12+n));else assert(/^[a-z]/.test(t),"unexpected critical PNG chunk");i+=12+n}return Buffer.concat(parts)}
function worker(version,hashes){
 let sw=read(lab+"arq01b2-sw.js").replaceAll("arq-b2-shell-","hs-archivum-020-shell-");
 sw=between(sw,' if(e.data?.type==="rollback"', '\n});', ` if(e.data?.type==="rollback"&&VERSION===2&&e.source?.url===location.origin+"/index.html"&&e.ports[0]){
  e.waitUntil((async()=>{
   try{
    if(!await complete(1))throw Error("incomplete");
    const m=await caches.open(CONTROL);
    await m.put("/selected",new Response("1"));
    e.ports[0].postMessage({selected:1});
   }catch{e.ports[0].postMessage({selected:null})}
  })());
 }`);
 // A fresh navigation key avoids reusing a version-2 document during rollback.
 sw=replace(sw,"||u.search||", '||(u.search&&!(e.request.mode==="navigate"&&u.pathname==="/index.html"&&u.search==="?rollback=1"))||');
 sw=replace(sw,'  const c=await caches.open("hs-archivum-020-shell-"+version),r=', `  if(u.search&&version!==1)return new Response("Rollback unavailable",{status:409});
  const c=await caches.open("hs-archivum-020-shell-"+version),r=`);
 return sw.replace("__SHELL_VERSION__",version).replace("__SHELL_HASHES__",hashes);
}
function build(out){
 assert(!fs.existsSync(out),"output must not exist");
 const code=domain(),w={};vm.runInNewContext(code,{window:w});const registry=w.HSBookRegistry;
 const units=registry.list().flatMap(b=>b.units.map(u=>({book:b.slug,id:u.id,index:u.index,playlistKey:registry.playlistKey(b.slug,u.index)})));
 const historical=JSON.parse(read("docs/ARQ01D1_BUILD_AUDIT.json")).units;
 assert.deepEqual(JSON.parse(JSON.stringify(units.slice(0,67))),historical);assert.equal(units.length,94);assert.equal(new Set(units.map(u=>u.playlistKey)).size,94);
 const struct=JSON.parse(read("docs/LEGION_V020_STRUCTURE_SAFE.json"));assert.deepEqual(JSON.parse(JSON.stringify(registry.get("legion").units.map(u=>[u.index,u.id,u.part,u.chapterNumber,u.kind]))),struct.units.map(u=>[u.sequenceIndex,u.unitId,u.part,u.chapter,u.type]));
 const archive=JSON.stringify(sourceArchive());
 const result={archive:sha(archive),format:"legion-reader-local-audit-1",units,versions:{}},shell={};
 for(const version of ["1","2"]){
  let html=read(lab+"arq01b2-view.html");
  html=replace(html,"<title>Heresy Score · Home</title>",'<title>Heresy Score · Archivum 0.20</title><link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#0d1510"><link rel="icon" href="/icon-192.png">');
  html=replace(html,'<span class="sigil" aria-hidden="true">✦</span>','<img class="sigil" src="/aquila.png" alt="">');
  html=replace(html,"Horus Heresy · Biblioteca","Archivum 0.20 · Local · "+version);
  html=replace(html,'<button id="library">Biblioteca</button>','<button id="library">Biblioteca</button><button id="reader">Leitura</button><button id="backup">Backup</button>');
  html=replace(html,'<p>Sem projeção autorizada.</p>','<p>Carregando perfil local…</p>');
  html=replace(html,'<script src="/view.js" defer></script>','<script src="/reader.js" defer></script><script src="/pwa.js" defer></script>');
  html=html.replace(">Archivum<",">Archivum Imperial<").replace(">Gótico<",">Gótico Imperial<");
  html=replace(html,'<body>' ,'<body data-generation="'+version+'">');
  const css=read(lab+"arq01b2-theme.css")+"\n"+read(local+"archivum.css");
  const ui=read(lab+"arq01b2-ux-contract.js")+"\n"+read(lab+"arq01b2-theme-policy.js")+"\n"+view();
  const a={"index.html":html,"theme.css":css,"reader.js":'(()=>{"use strict";const window=Object.create(null);\n'+code+'\nconst {HSLegionLocal}=window;try{\n'+ui+'\n}catch{document.getElementById("main").textContent="Perfil local indisponível ou incompatível. Dados preservados; não foi criada outra instalação."}})();',
    "pwa.js":read(local+"pwa.js").replace("__VERSION__",version),
    "app.webmanifest":JSON.stringify({id:"/index.html",name:"Heresy Score · Archivum 0.20 Integrado",short_name:"Archivum 20i",start_url:"/index.html",scope:"/",display:"standalone",background_color:"#0d1510",theme_color:"#17231a",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},{src:"/icon-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"}]})};
  for(const [n,p] of Object.entries(assets))a[n]=png(p);
  shell[version]=a;result.versions[version]=Object.fromEntries(Object.entries(a).map(([n,b])=>["/"+n,sha(b)]));
 }
 const hashes=JSON.stringify(result.versions);
 for(const version of ["1","2"]){
  const dir=path.join(out,"shell-"+version);fs.mkdirSync(dir,{recursive:true});
  const a=shell[version];a["sw.js"]=worker(version,hashes);
  for(const [n,b] of Object.entries(a)){fs.writeFileSync(path.join(dir,n),b);if(n.endsWith(".js"))new vm.Script(b.toString())}
  result.versions[version]["/sw.js"]=sha(a["sw.js"]);
 }

 fs.writeFileSync(path.join(out,"audit-manifest.json"),JSON.stringify(result,null,2)+"\n");audit(out);return result
}
function audit(out){
 const m=JSON.parse(fs.readFileSync(path.join(out,"audit-manifest.json")));assert.equal(m.units.length,94);
 const allow=["index.html","theme.css","reader.js","pwa.js","app.webmanifest","sw.js",...Object.keys(assets)].sort();
 assert.deepEqual(fs.readdirSync(out).sort(),["audit-manifest.json","shell-1","shell-2"]);

 for(const version of ["1","2"]){
  const dir=path.join(out,"shell-"+version);assert.deepEqual(fs.readdirSync(dir).sort(),allow);
  for(const n of allow){const b=fs.readFileSync(path.join(dir,n));assert.equal(sha(b),m.versions[version]["/"+n]);if(n.endsWith(".png")){for(let i=8;i<b.length;){const len=b.readUInt32BE(i),t=b.toString("ascii",i+4,i+8);assert(["IHDR","IDAT","IEND"].includes(t));i+=len+12}}else assert(!/https?:\/\/|reading_logs|heresy-score-v01|service_role|x-sync-token|private-maps|\.mobi|SYNTH_|\/grant|\/sync|MockPlaylist|reader-confirmed|test-control|window\.arq/.test(n==="reader.js"?b.toString().replace(/https:\/\/(?:open\.spotify\.com(?=")|open\.spotify\.com\/playlist\/|api\.spotify\.com\/v1|accounts\.spotify\.com\/(?:api\/token|authorize))/g,""):b.toString()),"forbidden distribution marker "+n)}
 }
 console.log("Legion audit PASS: 94 units, exact historical 67, allowlist + hashes, shell isolado, origens Spotify restritas e acervo separado.");
 return m;
}
// The host reads its checkout. No unreleased archive or timelines in the kit.
function sourceArchive(){return require("./archive-server").extract(read,repo)}
function hostData(manifest){
 const archive=sourceArchive();
 assert.equal(sha(JSON.stringify(archive)),manifest.archive,"archive checkout mismatch");
 const w={};vm.runInNewContext(domain(),{window:w});
 const registry=w.HSBookRegistry;
 const catalog=require("./catalog").project(registry,JSON.parse(read(local+"catalog.json")));
 const evidence=require("./editorial").evidence(read,registry,catalog);
 return {archive,review(book,index){
  return registry.unit(book,index)?evidence[registry.playlistKey(book,index)]:null;
 }};
}
module.exports={domain,view,build,audit,sourceArchive,hostData};
if(require.main===module){if(!process.argv[2])throw Error("usage: node build.js NEW_DIRECTORY");build(path.resolve(process.argv[2]))}
