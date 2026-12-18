"""Actual distribution bytes, no client hooks; harness credentials never shipped."""
import json,sys,time,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from arq01c2r1_diag import attach,await_activation
c=json.load(sys.stdin);origin=c["origin"]
def cookie(ctx,key):
 ctx.add_cookies([{"name":"hs_session","value":c["session"+key],"url":origin,"httpOnly":True,"sameSite":"Strict"}])
def openpage(ctx):
 page=ctx.new_page();page.goto(origin+"/demo",wait_until="load")
 expect(page.locator("#status")).to_contain_text("Leitor conectado",timeout=12000)
 assert page.evaluate("()=>window.arq===undefined&&window.HSReadingEngine===undefined&&window.HSArqRuntime===undefined&&window.HSBookRegistry===undefined")
 assert not page.evaluate("()=>document.cookie.includes('hs_session')")
 return page
def frame(page):
 page.locator("#open").click();f=page.frame_locator("iframe")
 expect(f.locator("#main")).not_to_contain_text("Sem projeção autorizada",timeout=10000);return f
def choose(f,name):f.locator("#library").click();f.locator('[data-book="'+name+'"]').click()
def click(f,command):
 b=f.locator('[data-command="'+command+'"]');expect(b).to_be_enabled();b.click()
def wait(f,s):expect(f.locator("#main")).to_contain_text(s,timeout=10000)
def profile(page,owner):
 return page.evaluate("""o=>{const id=localStorage.getItem('arq-c1-profile-'+o);return id?['arq-b2-reading-','arq-b2-journal-','arq-b3-music-'].map(k=>JSON.parse(localStorage.getItem(k+o+':'+id))):null}""",owner)
def version(page):
 return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel(),t=setTimeout(()=>resolve(null),1000);ch.port1.onmessage=e=>{clearTimeout(t);ch.port1.close();resolve(e.data)};navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
def hashes(page):
 for v in ["1","2"]:
  got=page.evaluate("""async v=>{const c=await caches.open('arq-b2-shell-'+v),o={};for(const r of await c.keys()){const p=new URL(r.url).pathname,b=await(await c.match(r)).arrayBuffer();o[p]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}return o}""",v)
  expected={k:x for k,x in c["manifest"]["versions"][v].items() if k!="/demo-sw.js"}
  assert got==expected
with sync_playwright() as p:
 def launch():
  return p.chromium.launch_persistent_context(c["profile"],channel="msedge",headless=True,service_workers="allow",viewport={"width":390,"height":844},args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 ctx=launch()
 try:
  # No credentials -> no profile, no UI.
  anon=ctx.new_page();anon.goto(origin+"/demo",wait_until="load");anon.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
  expect(anon.locator("#status")).to_have_text("Sem identidade");assert profile(anon,c["ownerB"]) is None
  for route in ["/test-control","/mock-spotify","/package","/lab.js","/data","/audit-manifest.json"]:
   assert ctx.request.get(origin+route).status==404
  # An occupied generation without C4 binding must not be silently adopted.
  owner=c["ownerB"]
  anon.evaluate("""o=>{const i='a'.repeat(32);localStorage.setItem('arq-c1-profile-'+o,i);for(const [k,v] of [['arq-b2-reading-',null],['arq-b2-journal-',{version:1,protocol:2,pending:{},conflicts:{},receipts:{},reopened:{},archive:{}}],['arq-b3-music-',{version:1,uncertain:[],created:[],confirmed:[]}]])localStorage.setItem(k+o+':'+i,JSON.stringify(v))}""",owner)
  seeded=profile(anon,owner);cookie(ctx,"B");anon.locator("#session").click();anon.wait_for_timeout(700)
  expect(anon.locator("#status")).to_have_text("Sem identidade");assert profile(anon,owner)==seeded
  assert anon.evaluate("o=>localStorage.getItem('arq-c4-binding-'+o)===null",owner)
  # Remove only the artificial setup, not any actual profile.
  anon.evaluate("""o=>{const i='a'.repeat(32);for(const k of ['arq-b2-reading-','arq-b2-journal-','arq-b3-music-'])localStorage.removeItem(k+o+':'+i);localStorage.removeItem('arq-c1-profile-'+o);localStorage.removeItem('arq-b2-selection')}""",owner)
  anon.close();page=openpage(ctx)
  assert version(page)==1
  f=frame(page);expect(f.locator(".flow-action")).to_have_count(0);page.locator("#close").click()
  # Update using filesystem-only harness switch, no control endpoint.
  attach(page,"C4");Path(c["versionFile"]).write_text("2")
  page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  assert await_activation(page,45) and version(page)==2
  hashes(page);page.close();page=openpage(ctx)
  f=frame(page);choose(f,"fulgrim");expect(f.locator(".unit-picker option")).to_have_count(25)
  # UI denies legacy arbitrary command; no window API, no token in child.
  before=profile(page,c["ownerB"])
  f.locator("body").evaluate("""()=>{const n=document.querySelector('meta[name=arq-nonce]').content,o=document.querySelector('meta[name=arq-parent]').content;parent.postMessage({type:'arq-command',nonce:n,seq:0,command:'log',book:'fulgrim',unit:'chapter-1'},o)}""")
  f.locator("body").evaluate("""()=>{const n=document.querySelector('meta[name=arq-nonce]').content,o=document.querySelector('meta[name=arq-parent]').content;parent.postMessage({type:'arq-command',nonce:n,seq,command:'log',book:'fulgrim',unit:'chapter-1'},o);parent.postMessage({type:'arq-command',nonce:n,seq,command:'start',book:'descent-of-angels',unit:'prelude'},o)}""")
  page.wait_for_timeout(150);assert profile(page,c["ownerB"])==before
  page.evaluate("""()=>{window.c4Seen=[];addEventListener('message',e=>{if(e.source===document.querySelector('iframe')?.contentWindow&&e.data?.type==='arq-command')window.c4Seen.push(e.data.command)})}""")
  f.locator('[data-command="start"]').evaluate("b=>{b.click();b.click()}")
  wait(f,"Em leitura");assert page.evaluate("window.c4Seen.filter(x=>x==='start').length")==1;click(f,"pause");wait(f,"Pausada");click(f,"resume");wait(f,"Em leitura");click(f,"finish");wait(f,"Concluída localmente")
  assert "Narrativa: bloqueada" in f.locator("#main").inner_text()
  click(f,"sync");wait(f,"Recibo confirmado");assert "Narrativa: autorizada" in f.locator("#main").inner_text()
  saved=profile(page,c["ownerB"]);assert len(saved[1]["receipts"])==1
  second=openpage(ctx);sf=frame(second);sf.locator('[data-book="fulgrim"]').click();expect(sf.locator('[data-command="start"]')).to_have_count(0);second.close()
  # Direct legacy HTTP and wrong identity binding denied by fixture gateway.
  head={"Origin":origin,"content-type":"application/json","x-hs-protocol":"1","x-hs-reader":c["idB"]}
  assert ctx.request.post(origin+"/sync",headers=head,data={}).status==403
  head["x-hs-protocol"]="2";head["x-hs-reader"]=c["idA"]
  assert ctx.request.post(origin+"/sync",headers=head,data={"operation":"pushLog","payload":{"owner_hash":c["ownerA"]}}).status==403
  print("C4 PASS distribution update/hash, no public hooks, cookie binding, real UI/CAS, legacy/cross-reader denied, second writer blocked",flush=True)
  f.locator(".unit-picker").select_option("chapter-2");click(f,"start");wait(f,"Em leitura");click(f,"pause");wait(f,"Pausada")
  old=profile(page,c["ownerB"]);ctx.close();ctx=launch();ctx.set_offline(True)
  page=openpage(ctx);assert profile(page,c["ownerB"])==old
  f=frame(page);f.locator('[data-book="fulgrim"]').click();wait(f,"Pausada");wait(f,"Offline")
  expect(f.locator('[data-command="sync"]')).to_have_count(0)
  click(f,"resume");wait(f,"Em leitura");click(f,"finish");wait(f,"Concluída localmente")
  old=profile(page,c["ownerB"]);assert len(old[0]["books"]["fulgrim"]["done"])==2 and len(old[1]["receipts"])==1
  page.locator("#close").click();page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
  page.wait_for_function("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}""")
  page.close();page=openpage(ctx);assert profile(page,c["ownerB"])==old and version(page)==2
  f=frame(page);expect(f.locator(".flow-action")).to_have_count(0);page.locator("#close").click()
  ctx.set_offline(False)
  # Session cookies can disappear after closing a persistent context. Distinguish
  # unauthenticated denial from authenticated cross-reader denial.
  probe={"Origin":origin,"content-type":"application/json","x-hs-protocol":"2","x-hs-reader":c["idA"]}
  attempt=ctx.request.post(origin+"/sync",headers=probe,data={"operation":"pushLog","payload":{"owner_hash":c["ownerB"],"book_slug":"fulgrim","chapter":1}})
  print("D1 ROLLBACK initial cross-reader HTTP",attempt.status,flush=True)
  assert attempt.status in (401,403)
  cookie(ctx,"B")
  assert ctx.request.post(origin+"/grant",headers={"Origin":origin,"content-type":"application/json","x-hs-protocol":"2"},data={}).status==200
  # Rollback changes shell only, not server authorization. A legacy upsert shape
  # with an otherwise valid cookie and a legacy protocol must remain rejected.
  legacy={"owner_hash":c["ownerB"],"book_slug":"fulgrim","chapter":1,"minutes":99,"payload":{"minutes":99}}
  headers={"Origin":origin,"content-type":"application/json","x-hs-protocol":"1","x-hs-reader":c["idB"],"Prefer":"resolution=merge-duplicates,return=minimal"}
  assert ctx.request.post(origin+"/rest/v1/reading_logs?on_conflict=owner_hash,book_slug,chapter",headers=headers,data=legacy).status==404
  assert ctx.request.post(origin+"/sync",headers=headers,data={"operation":"pushLog","payload":legacy}).status==403
  headers["x-hs-protocol"]="2";headers["x-hs-reader"]=c["idA"]
  assert ctx.request.post(origin+"/sync",headers=headers,data={"operation":"pushLog","payload":legacy}).status==403
  assert profile(page,c["ownerB"])==old
  print("D1 ROLLBACK PASS old REST/upsert, protocol1 and cross-reader denied; state intact",flush=True)
  cookie(ctx,"A");page.locator("#session").click();expect(page.locator("#status")).to_contain_text("Leitor conectado")
  page.wait_for_function("o=>JSON.parse(localStorage.getItem('arq-b2-selection')).reader===o",arg=c["ownerA"])
  assert profile(page,c["ownerB"])==old
  assert profile(page,c["ownerA"])[0] is None
  cdp=ctx.new_cdp_session(page);assert not cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
  cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"})
  cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"})
  print("C4 PASS offline full restart, local finish, rollback preserved raw profile/receipt, signed identity switch, install/uninstall (not standalone launch)",flush=True)
  assert page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-1');await c.put('/theme.css',new Response('tampered'));return (await fetch('/theme.css')).status}""")==503
  page.locator("#logout").click();expect(page.locator("#status")).to_have_text("Sem identidade")
  assert profile(page,c["ownerB"])==old
  print("C4 PASS corrupt cache fail-closed, logout invalidates local context without deleting history; occupied unbound profile denied",flush=True)
 finally:ctx.close()
