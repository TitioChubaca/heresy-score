"""C3 first functional flow through actual sandbox UI. Loopback synthetic identity only."""
import json,sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from arq01c2r1_diag import attach,snapshot,await_activation,verify_caches
c=json.load(sys.stdin);origin=c["origin"];book="fulgrim";captures=Path(c["captures"])
def ctl(ctx,path,data={}):
 r=ctx.request.post(origin+path,data=data,headers={"x-lab-control":c["control"]});assert r.ok;return r.json()
def openpage(ctx):
 page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller?.state==='activated'");return page
def profile(page):return page.evaluate("()=>arq.exportProfile()")
def connect(page,who="synthetic-b"):
 assert page.evaluate("([o,t])=>arq.connect(o,t)",[who,c["tokenB"] if who=="synthetic-b" else c["token"]])
def frame(page):
 page.locator("#open").click();page.wait_for_function("()=>arq.ready()");return page.frame_locator("iframe")
def click(f,name):
 b=f.locator('[data-command="'+name+'"]');expect(b).to_be_enabled();b.click()
def wait_text(f,s,timeout=5000):expect(f.locator("#main")).to_contain_text(s,timeout=timeout)
def choose(f,unit):
 f.locator(".unit-picker").select_option(unit)
def capture(page,name):page.screenshot(path=str(captures/(name+".png")),full_page=True)
def status(page):
 return page.evaluate("()=>arq.snapshot().books.find(b=>b.id==='fulgrim')")
def pause_lock(page):
 page.evaluate("""()=>{window.c3Held=false;window.c3Release=null;navigator.locks.request('hs-sync:arq-b2-journal-synthetic-b',()=>{window.c3Held=true;return new Promise(r=>window.c3Release=r)})}""")
 page.wait_for_function("()=>window.c3Held")
def release(page):page.evaluate("()=>window.c3Release()")
with sync_playwright() as p:
 def launch():
  return p.chromium.launch_persistent_context(c["profile"],channel="msedge",headless=True,service_workers="allow",viewport={"width":390,"height":844},args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 ctx=launch()
 try:
  ctl(ctx,"/test-control",{"shell":1});page=openpage(ctx);connect(page)
  # Existing shell 1 is passive. Actual update, version 2 exposes bounded UI.
  f=frame(page);expect(f.locator(".flow-action")).to_have_count(0);page.locator("#close").click()
  diag=attach(page,"C3");ctl(ctx,"/test-control",{"shell":2})
  page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  active=await_activation(page,45)
  v=page.evaluate("""()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=e=>r(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[c.port2])})""")
  observed=snapshot(page,"C3 after",v);assert active and v==2 and observed["active"]["state"]=="activated";verify_caches(ctx,origin,observed,"C3")
  page.close();page=openpage(ctx);assert page.evaluate("arq.build")=="2";connect(page)
  f=frame(page);f.locator("#library").click();expect(f.locator(".book-card")).to_have_count(3)
  f.locator('[data-book="'+book+'"]').click();wait_text(f,"Fulgrim");expect(f.locator(".unit-picker")).to_have_value("chapter-1")
  capture(page,"01-library-to-unit")
  # Switch via actual library card, compare all 67 public registry units and exact identities.
  f.locator("#library").click();f.locator('[data-book="descent-of-angels"]').click();expect(f.locator(".unit-picker")).to_have_value("prelude");expect(f.locator(".unit-picker option")).to_have_count(25)
  f.locator("#library").click();f.locator('[data-book="flight-of-the-eisenstein"]').click();expect(f.locator(".unit-picker option")).to_have_count(17)
  f.locator("#library").click();f.locator('[data-book="'+book+'"]').click();expect(f.locator(".unit-picker option")).to_have_count(25)
  assert page.evaluate("""()=>{const r=HSBookRegistry,all=r.list().flatMap(b=>b.units.map(u=>[b.slug,u.id,r.playlistKey(b.slug,u.index)]));return all.length===67&&new Set(all.map(x=>x[2])).size===67&&all.every(x=>r.unitById(x[0],x[1])&&x[2]===x[0]+':'+r.unitById(x[0],x[1]).index)}""")
  for width in [320,390,430,1440]:
   page.set_viewport_size({"width":width,"height":900})
   assert f.locator("body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
   capture(page,"reading-"+str(width))
  page.set_viewport_size({"width":390,"height":844})
  # Arbitrary parent message and a child legacy command must not cause writes.
  before=profile(page)
  page.evaluate("window.postMessage({type:'arq-command',command:'start',nonce:'wrong',seq:1,book:'fulgrim',unit:'chapter-1'},'*')")
  # Test frame command forged with correct nonce but stale seq, then an unlisted operation.
  f.locator("body").evaluate("""()=>{const n=document.querySelector('meta[name=arq-nonce]').content,o=document.querySelector('meta[name=arq-parent]').content;parent.postMessage({type:'arq-command',nonce:n,seq:0,command:'start',book:'fulgrim',unit:'chapter-1'},o);parent.postMessage({type:'arq-command',nonce:n,seq:999,command:'log',book:'fulgrim',unit:'chapter-1'},o)}""")
  f.locator("body").evaluate("""()=>{window.c3Seq=0;addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='arq-snapshot')window.c3Seq=e.data.seq})}""")
  assert page.evaluate("arq.refresh()")
  f.locator("body").evaluate("""()=>{const n=document.querySelector('meta[name=arq-nonce]').content,o=document.querySelector('meta[name=arq-parent]').content;parent.postMessage({type:'arq-command',nonce:n,seq:window.c3Seq,command:'log',book:'fulgrim',unit:'chapter-1'},o);parent.postMessage({type:'arq-command',nonce:n,seq:window.c3Seq,command:'start',book:'descent-of-angels',unit:'prelude'},o)}""")
  page.wait_for_timeout(150);assert profile(page)==before
  # Close the view while a scoped start is queued behind the actual journal lock.
  pause_lock(page);click(f,"start");wait_text(f,"Processando");page.locator("#close").click();release(page)
  page.wait_for_timeout(250);assert profile(page)==before
  f=frame(page);f.locator('[data-book="'+book+'"]').click()
  # Real rapid duplicated click via same DOM node, and duplicate command with same sequence.
  page.evaluate("""()=>{window.c3Accepted=[];addEventListener('message',e=>{if(e.source===document.querySelector('iframe')?.contentWindow&&e.data?.type==='arq-command')window.c3Accepted.push(e.data.command)})}""")
  f.locator('[data-command="start"]').evaluate("b=>{b.click();b.click()}")
  wait_text(f,"Em leitura");assert page.evaluate("window.c3Accepted.filter(x=>x==='start').length")==1
  page.wait_for_timeout(120);click(f,"pause");wait_text(f,"Pausada");capture(page,"05-paused")
  paused=profile(page);assert paused["reading"]["active"]["paused"]
  assert paused["reading"]["active"]["startedAt"]>1700000000000
  # A second tab can see state but cannot become writer while first holds lock.
  second=openpage(ctx);second.wait_for_function("()=>arq.snapshot().activeId==='fulgrim'")
  sf=frame(second);sf.locator('[data-book="'+book+'"]').click();expect(sf.locator('[data-command="resume"]')).to_have_count(0);second.close()
  click(f,"resume");wait_text(f,"Em leitura")
  ctl(ctx,"/test-control",{"failMusic":True})
  r=page.evaluate("()=>arq.musical('createPlaylist',1,{name:'Synthetic C3 failure'})")
  assert not r["ok"] and r["outcomeUnknown"],r
  assert ctl(ctx,"/test-control")["music"]["effects"]==0
  click(f,"finish");wait_text(f,"Concluída localmente")
  assert status(page)["completedUnits"]==1 and status(page)["confirmed"]==0
  assert not page.evaluate("()=>arq.resource('fulgrim',1,'narrative')")["ok"]
  capture(page,"02-local-not-confirmed")
  # A UI sync queued before view close must not dispatch any CAS or persist a pending intent.
  pre=profile(page);pause_lock(page);click(f,"sync");wait_text(f,"Processando");page.locator("#close").click();release(page);page.wait_for_timeout(200)
  assert profile(page)==pre and ctl(ctx,"/c3-count")["pushes"]==0
  f=frame(page);f.locator('[data-book="'+book+'"]').click();choose(f,"chapter-1")
  ctl(ctx,"/c3-timeout");click(f,"sync");wait_text(f,"Resultado incerto",timeout=14000)
  pending=profile(page);assert len(pending["journal"]["pending"])==1 and ctl(ctx,"/c3-count")["pushes"]==1
  expect(f.locator('[data-command="sync"]')).to_have_count(0)
  click(f,"verify");wait_text(f,"Recibo confirmado");assert ctl(ctx,"/c3-count")["pushes"]==1
  assert status(page)["confirmed"]==1 and page.evaluate("()=>arq.resource('fulgrim',1,'narrative')")["ok"]
  assert not page.evaluate("()=>arq.resource('fulgrim',2,'narrative')")["ok"]
  capture(page,"03-confirmed")
  f.locator("#library").click();wait_text(f,"1 / 25")
  print("C3 PASS UI library/book/unit/start/pause/resume/finish/local/verify/confirmed/library; music failure independent, queued close and second tab blocked",flush=True)
  # Offline, preserve completed history and a newly paused session across full context restart.
  f.locator('[data-book="'+book+'"]').click();choose(f,"chapter-2");expect(f.locator(".unit-picker")).to_have_value("chapter-2")
  ctx.set_offline(True);click(f,"start");wait_text(f,"Em leitura");click(f,"pause");wait_text(f,"Pausada")
  old=profile(page);ctx.close();ctx=launch();ctx.set_offline(True)
  page=openpage(ctx);page.wait_for_function("()=>arq.offlineReady()");assert profile(page)==old
  f=frame(page);f.locator('[data-book="'+book+'"]').click();wait_text(f,"Pausada")
  click(f,"resume");wait_text(f,"Em leitura");click(f,"finish");wait_text(f,"Concluída localmente")
  assert status(page)["completedUnits"]==2 and status(page)["confirmed"]==1
  expect(f.locator('[data-command="sync"]')).to_have_count(0)
  ctx.set_offline(False);connect(page);f=frame(page);f.locator('[data-book="'+book+'"]').click();choose(f,"chapter-2")
  # After commit but before response, switch reader. Old response cannot mutate the new reader.
  ctl(ctx,"/c3-delay");click(f,"sync");wait_text(f,"Processando")
  deadline=time.monotonic()+3
  while time.monotonic()<deadline and ctl(ctx,"/c3-count")["pushes"]<2:page.wait_for_timeout(80)
  assert ctl(ctx,"/c3-count")["pushes"]==2
  connect(page,"synthetic-a");page.wait_for_timeout(2700)
  assert page.locator("iframe").count()==0
  assert page.evaluate("()=>arq.snapshot().books.find(b=>b.id==='fulgrim').completedUnits")==0
  connect(page);f=frame(page);f.locator('[data-book="'+book+'"]').click();choose(f,"chapter-2");wait_text(f,"Resultado incerto")
  assert len(profile(page)["journal"]["pending"])==1
  assert ctl(ctx,"/c3-count")["pushes"]==2
  choose(f,"chapter-3");click(f,"start");wait_text(f,"Em leitura");click(f,"pause");wait_text(f,"Pausada")
  f.locator("#library").click();capture(page,"04-library-return")
  before=profile(page);assert before["reading"]["active"]["paused"] and len(before["journal"]["pending"])==1 and len(before["journal"]["receipts"])==1 and len(before["music"]["uncertain"])==1
  assert page.evaluate("()=>arq.resource('fulgrim',1,'narrative')")["ok"]
  assert not page.evaluate("()=>arq.resource('fulgrim',3,'narrative')")["ok"]
  print("C3 PASS offline restart/session, delayed identity switch, durable pending; no replay",flush=True)
  page.locator("#close").click()
  page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
  page.wait_for_function("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}""")
  page.close();page=openpage(ctx);assert page.evaluate("arq.build")=="1";connect(page);assert profile(page)==before
  assert page.evaluate("()=>arq.resource('fulgrim',1,'narrative')")["ok"]
  assert not page.evaluate("()=>arq.resource('fulgrim',3,'narrative')")["ok"]
  f=frame(page);expect(f.locator(".flow-action")).to_have_count(0)
  assert page.evaluate("()=>arq.verify(2)")["ok"]
  final=profile(page);assert len(final["journal"]["receipts"])==2 and not final["journal"]["pending"] and final["reading"]["active"]==before["reading"]["active"]
  assert ctl(ctx,"/c3-count")=={"pushes":2,"intents":2}
  print("C3 PASS rollback passive shell; active session, pending, receipts, music journal, authorization preserved; verify without replay",flush=True)
 finally:ctx.close()
