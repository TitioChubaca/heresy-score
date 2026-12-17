"""Controlled A/B with unmodified SW, identical observer except version messages.
All profiles disposable. Diagnostic recovery after a failed deadline never counts as PASS."""
import json,os,sys,time,hashlib
from playwright.sync_api import sync_playwright
from arq01c2r1_diag import snapshot,verify_caches
c=json.load(sys.stdin);origin=c["origin"];r3=os.environ.get("HS_R3_LIFECYCLE")=="1"
def emit(label,kind,**data):
 print("R2 TRACE "+json.dumps({"label":label,"kind":kind,"t":round(time.monotonic(),3),**data},sort_keys=True),flush=True)
def version(page):
 return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel();const timer=setTimeout(()=>{ch.port1.close();resolve(null)},1000);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data)};navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
def state(page):
 return page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration(),w=navigator.serviceWorker.controller;return {controller:w?.state||null,active:r?.active?.state||null,waiting:r?.waiting?.state||null,installing:r?.installing?.state||null,same:!!w&&w===r.active,newController:!!w&&w!==window.r2Outgoing,events:window.r2events||[],count:(await caches.keys()).includes('arq-b2-shell-2')?(await (await caches.open('arq-b2-shell-2')).keys()).length:0}}""")
def activated(s):
 return s["same"] and s["newController"] and s["controller"]=="activated" and s["active"]=="activated" and s["waiting"] is None and s["installing"] is None and s["count"]==9 and any(x[0]=="controllerchange" for x in s["events"])
INIT="""(()=>{if(location.origin==='null')return;const sw=navigator.serviceWorker;if(!sw)return;window.r2events=[];const seen=new WeakSet();const track=(w,role)=>{if(!w)return;window.r2events.push([role,w.state,performance.now()]);if(seen.has(w))return;seen.add(w);w.addEventListener('statechange',()=>window.r2events.push([role,w.state,performance.now()]))};const bind=r=>{if(!r)return r;track(r.installing,'installing');track(r.waiting,'waiting');track(r.active,'active');r.addEventListener('updatefound',()=>track(r.installing,'updatefound'));return r};const original=sw.register.bind(sw);sw.register=(...args)=>{window.r2events.push(['register','called',performance.now()]);return original(...args).then(r=>{window.r2events.push(['register','resolved',performance.now()]);return bind(r)})};sw.addEventListener('controllerchange',()=>track(sw.controller,'controllerchange'));sw.getRegistration().then(bind)})()"""
with sync_playwright() as p:
 def launch(profile):
  return p.chromium.launch_persistent_context(profile,channel="msedge",headless=True,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 def ctl(ctx,v):
  assert ctx.request.post(origin+"/test-control",data={"shell":v},headers={"x-lab-control":c["control"]}).ok
 def openpage(ctx,label):
  page=ctx.new_page()
  page.add_init_script(INIT)
  cdp=ctx.new_cdp_session(page)
  def versions(e):
   emit(label,"cdp-versions",versions=[{k:v.get(k) for k in ["versionId","status","runningStatus","controlledClients","scriptURL"]} for v in e.get("versions",[])])
  cdp.on("ServiceWorker.workerVersionUpdated",versions)
  cdp.on("ServiceWorker.workerRegistrationUpdated",lambda e:emit(label,"cdp-registration",registrations=e.get("registrations",[])))
  cdp.on("ServiceWorker.workerErrorReported",lambda e:emit(label,"cdp-error",error={k:e.get("errorMessage",{}).get(k) for k in ["errorMessage","sourceURL","lineNumber","versionId"]}))
  cdp.send("ServiceWorker.enable")
  page.goto(origin+"/demo",wait_until="load")
  page.wait_for_function("()=>!!window.arq&&navigator.serviceWorker.controller!==null")
  emit(label,"initial",state=state(page),version=version(page))
  if r3:emit(label,"client-id",target=cdp.send("Target.getTargetInfo")["targetInfo"]["targetId"],url=page.url)
  return page,cdp
 def neutral_observer(ctx,label):
  anchor=ctx.new_page()
  assert anchor.url=="about:blank"
  cdp=ctx.new_cdp_session(anchor);versions={}
  def event(e):
   for v in e.get("versions",[]):versions[v["versionId"]]={k:v.get(k) for k in ["versionId","status","runningStatus","controlledClients","scriptURL"]}
   emit(label,"neutral-versions",versions=list(versions.values()))
  cdp.on("ServiceWorker.workerVersionUpdated",event)
  cdp.on("ServiceWorker.workerRegistrationUpdated",lambda e:emit(label,"neutral-registration",registrations=e.get("registrations",[])))
  cdp.send("ServiceWorker.enable")
  return anchor,cdp,versions
 def client_close(ctx,page,cdp,label,s):
  # Diagnostic only, after deadline failure. The neutral observer does not navigate to scope.
  assert s["waiting"]=="installed"
  snap=snapshot(page,label+" pre-close",None);verify_caches(ctx,origin,snap,label+" pre-close")
  anchor,observer,versions=neutral_observer(ctx,label+"-close")
  page.wait_for_timeout(250)
  targets=cdp.send("Target.getTargets")["targetInfos"]
  own=cdp.send("Target.getTargetInfo")["targetInfo"]["targetId"]
  origin_pages=[x for x in ctx.pages if x.url.startswith(origin+"/")]
  emit(label,"close-before",target=own,clients=[{k:t.get(k) for k in ["targetId","type","url"]} for t in targets if t.get("url","").startswith(origin+"/")],versions=list(versions.values()),originPages=len(origin_pages))
  candidate=[k for k,v in versions.items() if v["status"]=="installed"]
  old=[k for k,v in versions.items() if v["status"]=="activated"]
  for x in origin_pages:x.close()
  emit(label,"closed",originPages=sum(x.url.startswith(origin+"/") for x in ctx.pages),candidate=candidate,old=old)
  stop=time.monotonic()+10;released=False
  while time.monotonic()<stop:
   if len(candidate)==1 and versions.get(candidate[0],{}).get("status")=="activated":released=True;break
   anchor.wait_for_timeout(100)
  emit(label,"close-end",released=released,observable=len(candidate)==1,versions=list(versions.values()),noExplicitUpdate=True)
  return {"releasedAfterClose":released,"closeObservable":len(candidate)==1}
 results=[]
 # Balanced ordering (ABBA) across two fresh and two restart pairs, no competing suites required.
 order=[("A",False),("B",False),("B",True),("A",True),("B",False),("A",False),("A",True),("B",True)]
 for i,(arm,restart) in enumerate(order[:c["attempts"]]):
  label=f"{i+1}-{arm}-"+("restart" if restart else "fresh")
  profile=os.path.join(c["tmp"],str(i));ctx=launch(profile);result={"label":label,"arm":arm,"restart":restart,"ok":False,"waitingObserved":False,"releasedAfterStop":False,"messages":0}
  try:
   ctl(ctx,1);page,cdp=openpage(ctx,label+"-initial");assert version(page)==1
   if restart:
    ctx.close();ctx=launch(profile);ctx.set_offline(True);page,cdp=openpage(ctx,label+"-restart");assert version(page)==1;ctx.set_offline(False)
   page.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
   page.evaluate("()=>{window.r2events=[];window.r2Outgoing=navigator.serviceWorker.controller}")
   # Same initial snapshot for both arms. One update only.
   snapshot(page,label+" before",1);ctl(ctx,2);start=time.monotonic()
   page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
   emit(label,"update-requested")
   deadline=start+40;waiting_since=None;last=None;ok=False
   while time.monotonic()<deadline:
    s=state(page)
    if arm=="A":
     v=version(page);result["messages"]+=1
     emit(label,"postMessage",version=v)
    else:v=None
    sig=(s["controller"],s["active"],s["waiting"],s["installing"],s["count"])
    if sig!=last:emit(label,"state",state=s);last=sig
    if s["waiting"]=="installed":
     result["waitingObserved"]=True
     if waiting_since is None:waiting_since=time.monotonic()
    if activated(s) and (arm=="B" or v==2):ok=True;break
    page.wait_for_timeout(100)
   result["elapsedMs"]=round((time.monotonic()-start)*1000)
   result["ok"]=ok
   if not ok:
    s=state(page);emit(label,"deadline-failure",state=s)
    # No version message, no update, no reload, no skipWaiting. Observe natural release separately.
    if arm=="A" and s["waiting"]=="installed":
     emit(label,"stop-probe-start",state=s)
     stop=time.monotonic()+10
     while time.monotonic()<stop:
      if activated(state(page)):result["releasedAfterStop"]=True;break
      page.wait_for_timeout(100)
     emit(label,"stop-probe-end",state=state(page),released=result["releasedAfterStop"])
   if r3 and not ok and state(page)["waiting"]=="installed":
    result.update(client_close(ctx,page,cdp,label,state(page)))
   else:
    s=snapshot(page,label+" after",version(page))
   if ok:
    assert s["controllerVersion"]==2 and s["active"]["state"]=="activated"
    verify_caches(ctx,origin,s,label)
    page.close();page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");assert page.evaluate("arq.build")=="2"
    ctx.set_offline(True);page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
    deadline=time.monotonic()+10
    while time.monotonic()<deadline:
     if page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}"""):break
     page.wait_for_timeout(100)
    assert page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control'),r=await c.match('/selected');return !!r&&await r.text()==='1'}""")
    page.close();page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");assert page.evaluate("arq.build")=="1" and version(page)==2
    result["rollback"]=True
  except Exception as e:
   result["ok"]=False;result["error"]=type(e).__name__+": "+str(e)[:300]
  finally:
   ctx.close();results.append(result);emit(label,"result",result=result)
 print("R2 AB RESULT "+json.dumps(results),flush=True)
 sys.exit(1 if any(not x["ok"] for x in results) else 0)
