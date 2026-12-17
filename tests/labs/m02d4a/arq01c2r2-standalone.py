"""Standalone investigation using only a disposable profile and loopback origin."""
import json,sys,time,os
from playwright.sync_api import sync_playwright
c=json.load(sys.stdin);origin=c["origin"];profile=os.path.join(c["tmp"],"standalone-r2")
def out(kind,**data):print(("R3 STANDALONE " if c.get("authenticated") else "R2 STANDALONE ")+json.dumps({"kind":kind,**data}),flush=True)
auth=c.get("authenticated",False)
book="flight-of-the-eisenstein"
def launch(p):
 return p.chromium.launch_persistent_context(profile,channel="msedge",headless=False,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
def network(ctx,op):
 r=ctx.request.post(origin+"/r3-network/"+op,headers={"x-lab-control":c["control"]})
 assert r.ok
 return r.json()
def resource(page,n,kind):return page.evaluate("([b,n,k])=>arq.resource(b,n,k)",[book,n,kind])
def snapshot(page):return page.evaluate("()=>arq.exportProfile()")
with sync_playwright() as p:
 ctx=None;installed=False;cdp=None;cut=False;result={"default":False,"explicit":False,"offline":False,"state":False,"authorization":False,"uninstalled":False,"browserOffline":False,"networkProof":False,"cacheClean":False}
 try:
  ctx=launch(p)
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller!==null")
  cdp=ctx.new_cdp_session(page)
  assert not cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
  original=cdp.send("Browser.getWindowForTarget")["windowId"]
  if auth:
   assert page.evaluate("t=>arq.connect('synthetic-b',t)",c["tokenB"])
   assert page.evaluate("(b)=>arq.switchBook(b)",book)["ok"]
   assert page.evaluate("()=>arq.log(1,'synthetic R3 confirmed')")["ok"]
   assert page.evaluate("()=>arq.push(1,null)")["ok"]
   assert page.evaluate("()=>arq.log(2,'synthetic R3 local only')")["ok"]
   assert resource(page,1,"narrative")["ok"]
   assert resource(page,2,"music")["ok"]
   assert not resource(page,2,"narrative")["ok"]
   before=snapshot(page)
   assert before["reading"]["books"][book]["done"]["2"]["notes"]=="synthetic R3 local only"
   assert len(before["journal"]["receipts"])==1
   out("synthetic-profile-prepared",confirmed=1,local=2,receipt=1)
   manifest=page.evaluate("()=>fetch('/app.webmanifest').then(r=>r.json())")
   assert manifest["display"]=="standalone"
   out("manifest",display=manifest["display"])

  cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"});installed=True;out("installed")
  def inspect(label):
   target=cdp.send("PWA.launch",{"manifestId":origin+"/demo"}).get("targetId")
   out("launch",label=label,target=target)
   deadline=time.monotonic()+8;seen=set();verified=False;app=None
   while time.monotonic()<deadline:
    candidates=[t for t in cdp.send("Target.getTargets")["targetInfos"] if t.get("url","").startswith(origin+"/")]
    for t in candidates:
     tid=t["targetId"]
     try:wid=cdp.send("Browser.getWindowForTarget",{"targetId":tid})["windowId"]
     except Exception:wid=None
     desc=(tid,t["type"],wid)
     if desc not in seen:out("target",label=label,target=tid,type=t["type"],window=wid,original=original);seen.add(desc)
    for pg in ctx.pages:
     if not pg.url.startswith(origin+"/"):continue
     try:
      session=ctx.new_cdp_session(pg);wid=session.send("Browser.getWindowForTarget")["windowId"];session.detach()
      obs=pg.evaluate("()=>({standalone:matchMedia('(display-mode: standalone)').matches,ready:!!window.arq})")
      if obs["standalone"] and obs["ready"] and wid!=original:
       out("verified",label=label,window=wid,original=original,**obs);verified=True;app=pg;break
     except Exception as e:out("page-error",label=label,error=str(e)[:180])
    if verified:break
    page.wait_for_timeout(150)
   out("result",label=label,verified=verified)
   return app if auth else verified
  verified=inspect("default")
  result["default"]=bool(verified)
  if auth or not verified:
   if auth:
    for pg in list(ctx.pages):
     if pg!=page and pg.url.startswith(origin+"/"):pg.close()
   # Test only the installed app's user setting in this disposable profile.
   try:
    cdp.send("PWA.changeAppUserSettings",{"manifestId":origin+"/demo","displayMode":"standalone"})
    out("explicit-standalone-setting",accepted=True)
    explicit=inspect("explicit-setting");result["explicit"]=bool(explicit)
   except Exception as e:out("explicit-standalone-setting",accepted=False,error=str(e)[:250])
  if auth and result["explicit"]:
   # Persisted lease and package signatures are from the same loopback authority. Disable origin before full browser shutdown.
   # The normal tab owns the writer; no origin tabs are retained on restart.
   cut=True;net=network(ctx,"off");assert net["offline"];out("origin-cut",**net)
   ctx.close();ctx=None;cdp=None
   ctx=launch(p);ctx.set_offline(True)
   for pg in list(ctx.pages):
    if pg.url.startswith(origin+"/"):pg.close()
   page=ctx.new_page();assert page.url=="about:blank"
   cdp=ctx.new_cdp_session(page);original=cdp.send("Browser.getWindowForTarget")["windowId"]
   try:ctx.request.get(origin+"/manifest.json",timeout=3000);raise AssertionError("origin responded while cut")
   except AssertionError:raise
   except Exception as e:out("origin-unreachable",error=type(e).__name__)
   app=inspect("offline-restart")
   if app:
    result["offline"]=True
    app.wait_for_function("()=>arq.offlineReady()",timeout=10000)
    online=app.evaluate("()=>navigator.onLine")
    result["browserOffline"]=online is False
    out("navigator-status",online=online)
    build=app.evaluate("()=>arq.build");out("build",actual=build)
    assert build=="1","unexpected shell generation"
    after=snapshot(app)
    result["state"]=after==before
    out("state-comparison",identical=result["state"],changedSections=[k for k in before if before[k]!=after.get(k)])
    n=resource(app,1,"narrative");m=resource(app,2,"music");denied=resource(app,2,"narrative")
    sync=app.evaluate("()=>arq.snapshot().sync")
    result["authorization"]=bool(n.get("ok") and n.get("source")=="offline" and m.get("ok") and m.get("source")=="offline" and not denied.get("ok") and sync=="offline")
    out("authorization-comparison",confirmedNarrative=bool(n.get("ok")),narrativeSource=n.get("source"),nextMusic=bool(m.get("ok")),musicSource=m.get("source"),nextNarrativeDenied=not denied.get("ok"),sync=sync,passed=result["authorization"])
    clean=app.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-1'),keys=await c.keys();if(keys.length!==9)return false;for(const k of keys)if((await(await c.match(k)).text()).includes('SYNTH_NARRATIVE_'))return false;return true}""")
    result["cacheClean"]=bool(clean);out("cache-clean",passed=bool(clean))
   end=network(ctx,"status");result["networkProof"]=bool(end["offline"] and end["passed"]==net["passed"] and end["blocked"]>=net["blocked"]+1)
   out("network-proof",**end,passedUnchanged=end["passed"]==net["passed"],verified=result["networkProof"])
  elif auth:out("offline-not-executed",reason="explicit standalone not demonstrated")
 except Exception as e:
  import traceback
  out("not-verified",error=type(e).__name__+": "+str(e)[:250],line=traceback.extract_tb(e.__traceback__)[-1].lineno)
 finally:
  if cut and ctx:
   try:network(ctx,"on");ctx.set_offline(False)
   except Exception as e:out("network-cleanup-error",error=type(e).__name__)
  if installed and cdp:
   try:cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"});out("uninstalled");result["uninstalled"]=True
   except Exception as e:out("uninstall-failed",error=str(e)[:200])
  if ctx:ctx.close()
  if auth:out("final",**result)
if auth:sys.exit(0 if all(result[k] for k in ["explicit","offline","state","authorization","uninstalled","browserOffline","networkProof","cacheClean"]) else 1)
