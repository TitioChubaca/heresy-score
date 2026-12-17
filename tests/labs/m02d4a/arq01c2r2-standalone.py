"""Standalone investigation using only a disposable profile and loopback origin."""
import json,sys,time,os
from playwright.sync_api import sync_playwright
c=json.load(sys.stdin);origin=c["origin"];profile=os.path.join(c["tmp"],"standalone-r2")
def out(kind,**data):print("R2 STANDALONE "+json.dumps({"kind":kind,**data}),flush=True)
with sync_playwright() as p:
 ctx=None;installed=False;cdp=None
 try:
  ctx=p.chromium.launch_persistent_context(profile,channel="msedge",headless=False,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller!==null")
  cdp=ctx.new_cdp_session(page)
  assert not cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
  original=cdp.send("Browser.getWindowForTarget")["windowId"]
  cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"});installed=True;out("installed")
  def inspect(label):
   target=cdp.send("PWA.launch",{"manifestId":origin+"/demo"}).get("targetId")
   out("launch",label=label,target=target)
   deadline=time.monotonic()+8;seen=set();verified=False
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
       out("verified",label=label,window=wid,original=original,**obs);verified=True;break
     except Exception as e:out("page-error",label=label,error=str(e)[:180])
    if verified:break
    page.wait_for_timeout(150)
   out("result",label=label,verified=verified)
   return verified
  verified=inspect("default")
  if not verified:
   # Test only the installed app's user setting in this disposable profile.
   try:
    cdp.send("PWA.changeAppUserSettings",{"manifestId":origin+"/demo","displayMode":"standalone"})
    out("explicit-standalone-setting",accepted=True)
    inspect("explicit-setting")
   except Exception as e:out("explicit-standalone-setting",accepted=False,error=str(e)[:250])
 except Exception as e:out("not-verified",error=str(e)[:250])
 finally:
  if installed:
   try:cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"});out("uninstalled")
   except Exception as e:out("uninstall-failed",error=str(e)[:200])
  if ctx:ctx.close()
