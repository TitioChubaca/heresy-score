"""Standalone is an independent disposable Edge probe; install success is not launch proof."""
import json,sys,time,os
from playwright.sync_api import sync_playwright
c=json.load(sys.stdin);origin=c["origin"];profile=os.path.join(c["tmp"],"standalone")
with sync_playwright() as p:
 ctx=None;installed=False;cdp=None;session=None
 try:
  ctx=p.chromium.launch_persistent_context(profile,channel="msedge",headless=False,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller!==null")
  cdp=ctx.new_cdp_session(page)
  errors=cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
  print("R1 STANDALONE INSTALLABILITY",json.dumps(errors),flush=True)
  assert not errors
  cdp.send("PWA.install",{"manifestId":origin+"/demo","installUrlOrBundleUrl":origin+"/demo"});installed=True
  print("R1 STANDALONE INSTALL success",flush=True)
  target=cdp.send("PWA.launch",{"manifestId":origin+"/demo"}).get("targetId")
  print("R1 STANDALONE TARGET",bool(target),flush=True)
  assert target
  original_window=cdp.send("Browser.getWindowForTarget").get("windowId")
  launched_window=cdp.send("Browser.getWindowForTarget",{"targetId":target}).get("windowId")
  print("R1 STANDALONE DISTINCT WINDOW",original_window!=launched_window,flush=True)
  # The launched app is not necessarily surfaced as a Playwright Page.
  session=cdp.send("Target.attachToTarget",{"targetId":target,"flatten":False})["sessionId"]
  results={}
  def recv(e):
   if e.get("sessionId")==session:
    m=json.loads(e["message"])
    if m.get("id"):results[m["id"]]=m
  cdp.on("Target.receivedMessageFromTarget",recv)
  deadline=time.monotonic()+8;seq=0;verified=False
  while time.monotonic()<deadline:
   seq+=1
   cdp.send("Target.sendMessageToTarget",{"sessionId":session,"message":json.dumps({"id":seq,"method":"Runtime.evaluate","params":{"expression":"({url:location.href,standalone:matchMedia('(display-mode: standalone)').matches,ready:!!window.arq})","returnByValue":True}})})
   while seq not in results and time.monotonic()<deadline:page.wait_for_timeout(100)
   if seq not in results:break
   value=results[seq].get("result",{}).get("result",{}).get("value",{})
   print("R1 STANDALONE OBSERVED",json.dumps(value),flush=True)
   if value.get("url")==origin+"/demo" and value.get("standalone") is True and value.get("ready") is True and original_window!=launched_window:verified=True;break
   page.wait_for_timeout(100)
  print("R1 STANDALONE VERIFIED",verified,flush=True)
 except Exception as e:
  print("R1 STANDALONE NOT VERIFIED",type(e).__name__,str(e)[:300],flush=True)
 finally:
  if session and cdp:
   try:cdp.send("Target.detachFromTarget",{"sessionId":session})
   except Exception as e:print("R1 STANDALONE DETACH",str(e)[:120],flush=True)
  if installed and cdp:
   try:cdp.send("PWA.uninstall",{"manifestId":origin+"/demo"});print("R1 STANDALONE UNINSTALL success",flush=True)
   except Exception as e:print("R1 STANDALONE UNINSTALL FAILED",str(e)[:200],flush=True)
  if ctx:ctx.close()
