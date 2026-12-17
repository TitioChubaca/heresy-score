"""Isolated real Edge: compare fresh and restarted profiles, exact old wait criteria."""
import json,sys,time,os
from playwright.sync_api import sync_playwright
from arq01c2r1_diag import attach,snapshot,await_activation,verify_caches
c=json.load(sys.stdin);origin=c["origin"]
def version(page):
 return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
with sync_playwright() as p:
 def launch(profile):
  return p.chromium.launch_persistent_context(profile,channel="msedge",headless=True,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 def ctl(ctx,v):
  assert ctx.request.post(origin+"/test-control",data={"shell":v},headers={"x-lab-control":c["control"]}).ok
 def openpage(ctx):
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller!==null");return page
 failures=0
 for i in range(c["attempts"]):
  label=f"isolated-{i+1}-"+("fresh" if i%2==0 else "restart")
  profile=os.path.join(c["tmp"],str(i));ctx=launch(profile)
  try:
   ctl(ctx,1);page=openpage(ctx);assert version(page)==1
   if i%2:
    ctx.close();ctx=launch(profile);ctx.set_offline(True);page=openpage(ctx);assert version(page)==1;ctx.set_offline(False)
   attach(page,label);snapshot(page,label+" before",version(page));ctl(ctx,2)
   page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
   if os.environ.get("HS_R1_OLD_POLL")=="1":
    deadline=time.monotonic()+40
    while time.monotonic()<deadline:
     if version(page)==2 and page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration(),c=await caches.open('arq-b2-shell-2');return r.active?.state==='activated'&&(await c.keys()).length===9}"""):break
     page.wait_for_timeout(100)
   else:
    activated=await_activation(page,40)
   s=snapshot(page,label+" after",version(page))
   if os.environ.get("HS_R1_OLD_POLL")!="1":assert activated,"controllerchange and activation not observed"
   assert s["controllerVersion"]==2 and s["active"]["state"]=="activated" and len(s["caches"].get("arq-b2-shell-2",{}))==9
   verify_caches(ctx,origin,s,label)
   page.close();page=openpage(ctx);assert page.evaluate("arq.build")=="2"
   ctx.set_offline(True);page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
   deadline=time.monotonic()+10
   while time.monotonic()<deadline:
    if page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}"""):break
    page.wait_for_timeout(100)
   assert page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}""")
   page.close();page=openpage(ctx);assert page.evaluate("arq.build")=="1" and version(page)==2
   print("R1 ISOLATED PASS",label,flush=True)
  except Exception as e:
   failures+=1;print("R1 ISOLATED FAIL",label,type(e).__name__,str(e)[:200],flush=True)
  finally:ctx.close()
 print("R1 ISOLATED RESULT",c["attempts"]-failures,"/",c["attempts"],flush=True)
 sys.exit(1 if failures else 0)
