"""Disposable Edge; no personal browser profile, no external service."""
import json,sys,time
from playwright.sync_api import sync_playwright
c=json.load(sys.stdin);origin=c["origin"];owner="synthetic-b";book="descent-of-angels"
with sync_playwright() as p:
 def launch(profile):
  return p.chromium.launch_persistent_context(profile,channel="msedge",headless=True,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 def open_page(ctx):
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq");return page
 def connect(page): assert page.evaluate("t=>arq.connect('synthetic-b',t)",c["tokenB"])
 def write(page,op,*args):return page.evaluate("([op,args])=>arq.write(op,...args)",[op,list(args)])
 def cmd(page,op,details=None,verify=False):
  t=time.monotonic();r=page.evaluate("([op,d,v])=>arq.musical(op,1,d,v)",[op,details or {},verify])
  print("R2 CLIENT "+json.dumps({"suite":"C1","operation":op,"verify":verify,"ms":round((time.monotonic()-t)*1000),"ok":r.get("ok"),"code":r.get("code"),"unknown":r.get("outcomeUnknown",False)}),flush=True)
  return r
 def control(ctx,d={}):
  r=ctx.request.post(origin+"/test-control",data=d,headers={"x-lab-control":c["control"]});assert r.ok;return r.json()["music"]["effects"]
 def get_snapshot(page):return page.evaluate("()=>arq.exportProfile()")
 ctx=launch(c["profile"])
 try:
  page=open_page(ctx)
  assert not page.evaluate("t=>arq.connect('synthetic-b',t)",c["token"])
  assert page.evaluate("()=>localStorage.getItem('arq-c1-profile-synthetic-b')===null")
  assert not write(page,"log",1,"wrong reader")["ok"]
  connect(page);assert write(page,"switchBook",book)["ok"]
  assert write(page,"log",1,"synthetic C1")["ok"];assert page.evaluate("()=>arq.push(1,null)")["ok"]
  created=cmd(page,"createPlaylist",{"name":"Synthetic C1"})
  if not created["ok"] and created.get("outcomeUnknown"):
   pending=get_snapshot(page)["music"]["uncertain"]
   before_failed=control(ctx)
   blocked=cmd(page,"createPlaylist",{"name":"Synthetic C1"})
   assert blocked["code"]=="verification-required" and get_snapshot(page)["music"]["uncertain"]==pending
   assert control(ctx)==before_failed
   print("R2 UNEXPECTED CREATE TIMEOUT pending retained; replay blocked; effects unchanged during repeat",flush=True)
  assert created["ok"],created
  pl=created["data"]["id"];assert cmd(page,"replaceItems",{"playlistId":pl,"uris":["spotify:track:MockOne"]})["ok"];assert cmd(page,"play",{"playlistId":pl,"positionMs":0})["ok"]
  before=control(ctx,{"delayMusic":3000});lost=cmd(page,"next");assert not lost["ok"] and lost["outcomeUnknown"],lost;assert control(ctx)==before+1
  assert write(page,"reopen",1)["ok"]
  def lost_response(route):
   request=route.request
   if request.post_data_json.get("operation")=="pushLog":
    response=route.fetch();assert response.ok;route.abort("failed")
   else:route.continue_()
  page.route("**/sync",lost_response)
  rr=page.evaluate("()=>arq.push(1,'1','reopen')");assert not rr["ok"],rr
  page.unroute("**/sync",lost_response)
  assert write(page,"cancel")["code"]=="reconciliation-required"
  snap=get_snapshot(page)
  assert snap["version"]==2 and len(snap["journal"]["pending"])==1 and len(snap["music"]["uncertain"])==1
  assert len(snap["music"]["confirmed"])==3 and len(snap["music"]["created"])==1
  assert snap["reading"]["books"][book]["pendingReopens"]["1"]["record"]["notes"]=="synthetic C1"
  assert not page.evaluate("s=>arq.restoreProfile(s,'synthetic-b')",snap)["ok"]
  assert not page.evaluate("()=>arq.resource('descent-of-angels',1,'narrative')")["ok"]
  print("PASS C1 joint export: active reopen, durable read/music pending, confirmed music and playlist receipt",flush=True)
 finally:ctx.close()
 ctx=launch(c["restored"])
 try:
  page=open_page(ctx)
  assert not page.evaluate("s=>arq.restoreProfile(s,'synthetic-a')",snap)["ok"]
  # Inject credentials into a nested musical entry; canonical validation rejects the envelope.
  bad=json.loads(json.dumps(snap));bad["music"]["uncertain"][0][1]["payload"]["refreshToken"]="SYNTH_SECRET"
  assert not page.evaluate("s=>arq.restoreProfile(s,'synthetic-b')",bad)["ok"]
  # Failure just before activation: staged keys never become the active profile.
  page.evaluate("""()=>{window.origSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='arq-c1-profile-synthetic-b')throw Error('quota');return window.origSet.call(this,k,v)}}""")
  assert not page.evaluate("s=>arq.restoreProfile(s,'synthetic-b')",snap)["ok"]
  page.evaluate("()=>{Storage.prototype.setItem=window.origSet}")
  assert page.evaluate("()=>localStorage.getItem('arq-c1-profile-synthetic-b')===null")
  assert page.evaluate("s=>arq.restoreProfile(s,'synthetic-b')",snap)["ok"]
  connect(page);assert write(page,"cancel")["code"]=="reconciliation-required"
  assert cmd(page,"next")["code"]=="verification-required"
  assert page.evaluate("()=>arq.verify(1)")["ok"]
  assert cmd(page,"next",verify=True)["ok"];assert control(ctx)==before+1
  assert write(page,"cancel")["ok"]
  assert page.evaluate("()=>arq.push(1,'2','complete')")["ok"]
  assert write(page,"log",2,"newer record")["ok"]
  latest=get_snapshot(page);assert latest["reading"]["books"][book]["done"]["2"]["notes"]=="newer record"
  assert not page.evaluate("s=>arq.restoreProfile(s,'synthetic-b')",snap)["ok"]
  assert get_snapshot(page)==latest
  page.wait_for_function("()=>navigator.serviceWorker.controller!==null")
  cdp=ctx.new_cdp_session(page)
  manifest=cdp.send("Page.getAppManifest");assert not manifest.get("errors"),manifest.get("errors")
  installability=cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
  assert not installability,installability
  print("PASS C1 actual Chromium installability audit: zero errors",flush=True)
  # Headless Edge may not implement experimental PWA.install. Record actual result, not inferred installation.
  try:
   cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"})
   print("C1 PWA.install returned success in disposable profile",flush=True)
   try:
    if c.get("tryStandaloneLaunch"):
     launched=cdp.send("PWA.launch",{"manifestId":origin+"/demo"})
     print("C1 PWA.launch target returned:",bool(launched.get("targetId")),flush=True)
     deadline=time.monotonic()+5
     while time.monotonic()<deadline and len(ctx.pages)<2:page.wait_for_timeout(100)
     app=next((x for x in ctx.pages if x!=page and x.url.startswith(origin+"/demo")),None)
     if app:
      print("C1 standalone display-mode:",app.evaluate("()=>matchMedia('(display-mode: standalone)').matches"),flush=True)
      app.close()
   except Exception as e:print("C1 standalone launch not demonstrated:",str(e)[:180],flush=True)
   finally:
    cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"})
    print("C1 PWA.uninstall returned success",flush=True)
  except Exception as e:print("C1 standalone install not demonstrated:",str(e)[:180],flush=True)
  ctx.set_offline(True)
  page.reload(wait_until="load");page.wait_for_function("()=>!!window.arq")
  assert page.evaluate("()=>arq.snapshot().books.find(b=>b.id==='descent-of-angels').completedUnits")==2
  # Tamper cached neutral asset; worker must fail closed, not fetch another generation.
  status=page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-'+arq.build);await c.put('/theme.css',new Response('tampered'));return (await fetch('/theme.css')).status}""")
  assert status==503,status
  print("PASS C1 fresh-profile restore, quota before activation, receipt recovery, stale backup denial, offline and cache tamper",flush=True)
 finally:ctx.close()
 ctx=launch(c["legacy"])
 try:
  page=open_page(ctx)
  # Synthetic legacy v3 alias conflict: do not pick a winner.
  page.evaluate("""()=>{const b='flight-of-the-eisenstein',s={schemaVersion:3,activeBookSlug:b,done:{1:{minutes:5,notes:'legacy local'}},active:null,books:{[b]:{done:{1:{minutes:9,notes:'divergent'}},active:null}}};localStorage.setItem('arq-b2-reading-synthetic-b',JSON.stringify(s));localStorage.setItem('arq-b2-journal-synthetic-b',JSON.stringify({version:1,pending:{},conflicts:{},reopened:{}}))}""")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  assert not page.evaluate("t=>arq.connect('synthetic-b',t)",c["tokenB"])
  # Compatible v3 fixture with v1 empty journal; migration must explicitly require v2.
  page.evaluate("""()=>{const k='arq-b2-reading-synthetic-b',s=JSON.parse(localStorage.getItem(k));s.books[s.activeBookSlug].done=s.done;localStorage.setItem(k,JSON.stringify(s))}""")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  page.evaluate("""()=>{const k='arq-b2-journal-synthetic-b',raw=localStorage.getItem(k),validate=(j,o,protocol)=>{const s=HSBooks.migrate({activeBookSlug:'flight-of-the-eisenstein'});return HSConsolidatedSync.create({storage:{getItem:()=>typeof j==='string'?j:JSON.stringify(j)},storageKey:'j',state:s,registry:HSBookRegistry,persistence:HSPersistence,owner:()=>o,protocol,newOperationId:()=>crypto.randomUUID(),transport:()=>{throw Error('no network')},commit:()=>{},isLocalCurrent:()=>true}).inspectJournal()};const r=HSArqLabPolicy.migrateV1({raw,owner:'synthetic-b',approved:true,validateV1:(x,o)=>validate(x,o,1),validateV2:(x,o)=>validate(x,o,2),read:()=>localStorage.getItem(k),replace:v=>localStorage.setItem(k,v)});if(!r.ok)throw Error(r.code)}""")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',false)")["ok"]
  page.evaluate("""()=>{const k='arq-b2-reading-synthetic-b',s=JSON.parse(localStorage.getItem(k));s.unmapped={notes:'keep me'};localStorage.setItem(k,JSON.stringify(s))}""")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  page.evaluate("""()=>{const k='arq-b2-reading-synthetic-b',s=JSON.parse(localStorage.getItem(k));delete s.unmapped;localStorage.setItem(k,JSON.stringify(s))}""")
  assert page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  connect(page);migrated=get_snapshot(page);assert migrated["reading"]["books"]["flight-of-the-eisenstein"]["done"]["1"]["notes"]=="legacy local"
  assert page.evaluate("()=>localStorage.getItem('arq-b2-reading-synthetic-b')!==null")
  assert not page.evaluate("()=>arq.migrateProfile('synthetic-b',true)")["ok"]
  print("PASS C1 explicit v3 aliases and v1 journal migration, divergent aliases blocked, original preserved",flush=True)
 finally:ctx.close()
print("ARQ01C1 BROWSER PASS 3/3",flush=True)
