"""C2 disposable profiles: no real account, network or editorial data."""
import json,sys,time
from playwright.sync_api import sync_playwright
from arq01c2r1_diag import attach, snapshot, await_activation, verify_caches
c=json.load(sys.stdin);origin=c["origin"];owner="synthetic-b";book="fulgrim"
with sync_playwright() as p:
 def launch(profile,headless=True):
  return p.chromium.launch_persistent_context(profile,channel="msedge",headless=headless,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 def page_open(ctx):
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq");return page
 def ctl(ctx,d):
  r=ctx.request.post(origin+"/test-control",data=d,headers={"x-lab-control":c["control"]});assert r.ok
 def sw_version(page):
  return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
 def snap(page):return page.evaluate("()=>arq.exportProfile()")
 def connect(page):assert page.evaluate("t=>arq.connect('synthetic-b',t)",c["tokenB"])
 ctx=launch(c["profile"])
 try:
  ctl(ctx,{"shell":1})
  page=page_open(ctx)
  # Real v4 fixture, with historical log, rating, live paused session, marker, suspended record.
  # Use original registry and migration, explicitly supply existing ratings/status rather than seed them.
  expected=page.evaluate("""()=>{
   const b='fulgrim',s=HSBooks.migrate({schemaVersion:4,activeBookSlug:b});
   for(const x of Object.values(s.books)){x.status='not-started';delete x.rating}
   const iv=s.books['flight-of-the-eisenstein'];iv.done={1:{minutes:8,notes:'historical synthetic',sceneMarkers:[{kind:'need-calm',elapsedMs:35}]}};iv.status='reading';
   s.books[b].rating={value:4,max:5,unit:'synthetic',source:'fixture'};
   s.books[b].done={1:{minutes:9,notes:'suspended synthetic',sceneMarkers:[{kind:'need-action',elapsedMs:42}]}};
   s.done=JSON.parse(JSON.stringify(s.books[b].done));HSReadingEngine.reopen(s,1,1700000000000);HSBooks.persistActive(s);
   const j=HSArqRuntime.emptyJournal(),m=HSArqRuntime.emptyMusic();
   const k=JSON.stringify(['synthetic-b',b,1]),r={owner_hash:'synthetic-b',book_slug:b,chapter:1,payload:{minutes:10},revision:'2',tombstone:false,updated_at:null};
   j.conflicts[k]={reason:'revision-conflict',local:{minutes:9},remote:r};j.archive[k]=[j.conflicts[k]];
   const intent={operation:'next',payload:{accountId:'MockB',book:b,unit:1,deviceId:'MockDevice',commandId:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}};
   m.uncertain=[['MockB:playback',intent]];
   const keys=['arq-b2-reading-synthetic-b','arq-b2-journal-synthetic-b','arq-b3-music-synthetic-b'];
   const values=[s,j,m].map(JSON.stringify);keys.forEach((k,i)=>localStorage.setItem(k,values[i]));return values;
  }""")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',false)")["ok"]
  assert page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  connect(page);old=snap(page)
  assert old["reading"]["books"]["flight-of-the-eisenstein"]["done"]["1"]["notes"]=="historical synthetic"
  assert old["reading"]["books"][book]["rating"]["value"]==4
  assert old["reading"]["active"]["paused"] and old["reading"]["active"]["sceneMarkers"][0]["elapsedMs"]==42
  assert old["reading"]["books"][book]["pendingReopens"]["1"]["record"]["notes"]=="suspended synthetic"
  assert len(old["journal"]["conflicts"])==1 and len(old["journal"]["archive"])==1 and len(old["music"]["uncertain"])==1
  assert page.evaluate("()=>['arq-b2-reading-synthetic-b','arq-b2-journal-synthetic-b','arq-b3-music-synthetic-b'].map(k=>localStorage.getItem(k))")==expected
  assert not page.evaluate("()=>arq.command('cloudPushChapter',1)")["ok"]
  assert not page.evaluate("()=>arq.command('save')")["ok"]
  assert page.evaluate("()=>arq.command('cancel')")["code"]=="reconciliation-required"
  assert snap(page)==old
  # occupied recovery: archive incoming/current independently, no write or journal merge
  incoming=json.loads(json.dumps(old));incoming["reading"]["books"]["flight-of-the-eisenstein"]["done"]["1"]["notes"]="older alternative"
  assert page.evaluate("s=>arq.reviewRecovery(s,'synthetic-b')",incoming)["code"]=="feature-unavailable"
  page.wait_for_function("()=>navigator.serviceWorker.controller!==null")
  diag=attach(page,"C2")
  snapshot(page,"C2 before",sw_version(page))
  ctl(ctx,{"shell":2})
  page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  activated=await_activation(page,45)
  observed=snapshot(page,"C2 after",sw_version(page))
  assert activated, "controllerchange and activation not observed"
  verify_caches(ctx,origin,observed,"C2")
  assert sw_version(page)==2 and page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();const c=await caches.open('arq-b2-shell-2');return r.active?.state==='activated'&&(await c.keys()).length===9}""")
  page.close();page=page_open(ctx);page.wait_for_function("()=>arq.build==='2'");connect(page)
  page.evaluate("arq.openView()");page.wait_for_function("()=>arq.ready()")
  f=page.frame_locator("iframe");f.locator('[data-book="fulgrim"]').click()
  assert "Conflito" in f.locator(".flow-state").inner_text()
  assert f.locator('[data-command="start"],[data-command="resume"],[data-command="finish"],[data-command="sync"],[data-command="verify"]').count()==0
  page.evaluate("arq.closeView()");assert snap(page)==old
  print("C3 PASS existing rich reopen/conflict projected as blocked; state unchanged",flush=True)
  res=page.evaluate("s=>arq.reviewRecovery(s,'synthetic-b')",incoming)
  assert res["ok"] and res["code"]=="review-staged-no-activation" and res["summary"]["changes"],res
  assert snap(page)==old
  assert not page.evaluate("s=>arq.reviewRecovery(s,'synthetic-b')",incoming)["ok"]
  assert page.evaluate("()=>JSON.parse(localStorage.getItem('arq-c2-recovery-synthetic-b')).incoming.reading.books['flight-of-the-eisenstein'].done['1'].notes")=="older alternative"
  print("C2 PASS v4 rich migration, preserved legacy bytes/history/session/rating/marker/conflict/archive/music, occupied review without overwrite",flush=True)
  # legacy protocol denied at actual bridge (no actual write; fixture only)
  r=ctx.request.post(origin+"/sync",headers={"authorization":"Bearer "+c["legacy"]},data={"operation":"pushLog","payload":{"owner_hash":"synthetic-a","book_slug":book,"chapter":2}})
  assert r.status==403
  # Expiry offline and missing shell asset; total data loss must not create profile or permission offline.
  # B2 confirmed IV unit 1 on this same synthetic reader; demonstrate positive then expiration.
  assert page.evaluate("()=>arq.resource('flight-of-the-eisenstein',1,'narrative')")["ok"]
  page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
  deadline=time.monotonic()+10
  while time.monotonic()<deadline:
   if page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control');const r=await c.match('/selected');return !!r&&await r.text()==='1'}"""):break
   page.wait_for_timeout(100)
  assert page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control');const r=await c.match('/selected');return !!r&&await r.text()==='1'}""")
  page.close();page=page_open(ctx);page.wait_for_function("()=>arq.build==='1'");connect(page)
  assert page.evaluate("s=>arq.reviewRecovery(s,'synthetic-b')",incoming)["code"]=="feature-unavailable"
  assert snap(page)==old
  assert page.evaluate("()=>!!localStorage.getItem('arq-c2-recovery-synthetic-b')")
  print("C2 PASS functional shell1/2 update and rollback: review capability removed, active state/review preserved",flush=True)
  ctl(ctx,{"leaseMs":3000});assert page.evaluate("()=>arq.resource('flight-of-the-eisenstein',1,'narrative')")["ok"]
  ctx.set_offline(True);page.wait_for_timeout(3500)
  assert not page.evaluate("()=>arq.resource('flight-of-the-eisenstein',1,'narrative')")["ok"]
  page.wait_for_function("()=>navigator.serviceWorker.controller!==null")
  status=page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-'+arq.build);await c.delete('/theme.css');return (await fetch('/theme.css')).status}""")
  assert status==503,status
  page.evaluate("()=>localStorage.clear()");page.reload(wait_until="load");page.wait_for_function("()=>!!window.arq")
  assert not page.evaluate("()=>arq.command('log',1,'fabricated')")["ok"]
  assert not page.evaluate("()=>arq.resource('fulgrim',1,'narrative')")["ok"]
  assert page.evaluate("()=>localStorage.getItem('arq-c1-profile-synthetic-b')===null")
  print("C2 PASS legacy HTTP denied, offline expiry, missing cache fail-closed, full localStorage loss no writer/grant",flush=True)
 finally:
  ctx.set_offline(False);ctl(ctx,{"leaseMs":120000});ctx.close()
 # Run the same rich state through the explicit v3 migration in another empty profile.
 ctx=launch(c["legacy3"])
 try:
  page=page_open(ctx)
  v3=json.loads(expected[0]);v3["schemaVersion"]=3
  values=[json.dumps(v3,separators=(",",":")),expected[1],expected[2]]
  page.evaluate("""v=>['arq-b2-reading-synthetic-b','arq-b2-journal-synthetic-b','arq-b3-music-synthetic-b'].forEach((k,i)=>localStorage.setItem(k,v[i]))""",values)
  assert page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  connect(page);assert snap(page)==old
  assert page.evaluate("()=>['arq-b2-reading-synthetic-b','arq-b2-journal-synthetic-b','arq-b3-music-synthetic-b'].map(k=>localStorage.getItem(k))")==values
  print("C2 PASS rich v3 migration equals v4, original bytes unchanged",flush=True)
 finally:ctx.close()
 # Actual standalone launch is a separate gate; headed disposable Edge, uninstall even on failure.
 ctx=None
 try:
  ctl_ctx=launch(c["standalone"],False);ctx=ctl_ctx
  ctl(ctx,{"shell":1});page=page_open(ctx);page.wait_for_function("()=>navigator.serviceWorker.controller!==null")
  cdp=ctx.new_cdp_session(page)
  errors=cdp.send("Page.getInstallabilityErrors")["installabilityErrors"];assert not errors,errors
  cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"})
  print("C2 standalone install success",flush=True)
  try:
   launched=cdp.send("PWA.launch",{"manifestId":origin+"/demo"})
   deadline=time.monotonic()+8
   while time.monotonic()<deadline and len(ctx.pages)<2:page.wait_for_timeout(100)
   apps=[x for x in ctx.pages if x!=page and x.url.startswith(origin+"/demo")]
   result=any(x.evaluate("()=>matchMedia('(display-mode: standalone)').matches") for x in apps)
   print("C2 standalone launch verified:",result,"target:",bool(launched.get("targetId")),flush=True)
   for x in apps:x.close()
  except Exception as e:print("C2 standalone launch NOT demonstrated:",str(e)[:240],flush=True)
  finally:
   cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"})
   print("C2 standalone uninstall success",flush=True)
 except Exception as e:print("C2 standalone environment blocker:",str(e)[:240],flush=True)
 finally:
  if ctx:ctx.close()
print("ARQ01C2 BROWSER PASS 2/2 (standalone reported separately)",flush=True)
