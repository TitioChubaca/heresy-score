"""Observe lifecycle without changing worker or update criteria. Synthetic shell only."""
import json, os
def attach(page,label):
    cdp=None if os.environ.get("HS_R1_PASSIVE")=="1" else page.context.new_cdp_session(page)
    events=[]
    def event(name,e):
        if name=="versions":
            data=[{k:v.get(k) for k in ["versionId","status","runningStatus","scriptURL","controlledClients"]} for v in e.get("versions",[])]
        elif name=="error":
            data={k:e.get("errorMessage",{}).get(k) for k in ["errorMessage","sourceURL","lineNumber","versionId"]}
        else:data=[{k:v.get(k) for k in ["registrationId","scopeURL","isDeleted"]} for v in e.get("registrations",[])]
        events.append([name,data])
        print("R1 EVENT "+label+" "+json.dumps([name,data]),flush=True)
    if cdp:
     for name,method in [("versions","ServiceWorker.workerVersionUpdated"),("error","ServiceWorker.workerErrorReported"),("registration","ServiceWorker.workerRegistrationUpdated")]:
        cdp.on(method,lambda e,n=name:event(n,e))
     cdp.send("ServiceWorker.enable")
    page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();window.r1events=[];window.r2Outgoing=navigator.serviceWorker.controller;const track=(w,role)=>{if(!w)return;window.r1events.push([role,w.state]);w.addEventListener('statechange',()=>window.r1events.push([role,w.state]))};track(r?.installing,'installing');track(r?.waiting,'waiting');track(r?.active,'active');r?.addEventListener('updatefound',()=>track(r.installing,'updatefound'));navigator.serviceWorker.addEventListener('controllerchange',()=>track(navigator.serviceWorker.controller,'controllerchange'))}""")
    return cdp
def snapshot(page,label,controller=None):
    d=page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration(),s=w=>w?{state:w.state,url:w.scriptURL}:null;const result={installing:s(r?.installing),waiting:s(r?.waiting),active:s(r?.active),controller:s(navigator.serviceWorker.controller),events:window.r1events||[],caches:{}};for(const name of (await caches.keys()).filter(x=>/^arq-b2-shell-[12]$/.test(x))){const c=await caches.open(name),assets={};for(const k of await c.keys()){const res=await c.match(k),b=await res.arrayBuffer();assets[new URL(k.url).pathname]={sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join(''),bytes:b.byteLength}}result.caches[name]=assets}return result}""")
    d["controllerVersion"]=controller
    print("R1 SNAP "+label+" "+json.dumps(d,sort_keys=True),flush=True)
    return d


def await_activation(page,seconds):
    """Observe state, never wake the outgoing worker while it is being stopped.
    Keep original deadline and verify controller identity/version separately afterwards."""
    import time
    arm=os.environ.get("HS_R2_CHAIN_ARM","B")
    assert arm in ("A","B"),"invalid diagnostic arm"
    start=time.monotonic()
    deadline=start+seconds
    messages=0
    def version_probe():
        return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
    while time.monotonic()<deadline:
        if arm=="A":
            v=version_probe()
            messages+=1
            print("R2 CHAIN POLL "+json.dumps({"version":v,"ms":round((time.monotonic()-start)*1000)}),flush=True)
        else:v=None
        result=page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration(),w=navigator.serviceWorker.controller;return !!w&&w!==window.r2Outgoing&&w===r.active&&w.state==='activated'&&!r.waiting&&!r.installing&&(window.r1events||[]).some(x=>x[0]==='controllerchange')&&(await caches.keys()).includes('arq-b2-shell-2')&&(await (await caches.open('arq-b2-shell-2')).keys()).length===9}""")
        if result and (arm=="B" or v==2):
            print("R2 CHAIN ACTIVATION "+json.dumps({"arm":arm,"ok":True,"messages":messages,"ms":round((time.monotonic()-start)*1000)}),flush=True)
            return True
        page.wait_for_timeout(100)
    failed=page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();return {waiting:r?.waiting?.state||null,active:r?.active?.state||null,controller:navigator.serviceWorker.controller?.state||null,events:window.r1events||[]}}""")
    print("R2 CHAIN ACTIVATION "+json.dumps({"arm":arm,"ok":False,"messages":messages,"ms":round((time.monotonic()-start)*1000),"state":failed}),flush=True)
    if arm=="A" and failed["waiting"]=="installed":
        # Pure diagnostic after failure; never counts as a passed update.
        stop=time.monotonic()+10;released=False
        while time.monotonic()<stop:
            released=page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration(),w=navigator.serviceWorker.controller;return !!w&&w!==window.r2Outgoing&&w===r.active&&w.state==='activated'&&!r.waiting&&!r.installing&&(window.r1events||[]).some(x=>x[0]==='controllerchange')}""")
            if released:break
            page.wait_for_timeout(100)
        print("R2 CHAIN STOP "+json.dumps({"released":released,"noSecondUpdate":True}),flush=True)
    return False

def verify_caches(ctx,origin,snap,label):
    """After activation, independently compare both neutral cache generations to origin bytes."""
    import hashlib
    paths={"/demo","/demo.js","/view","/view.js","/theme.css","/manifest.json","/app.webmanifest","/icon-192.png","/icon-512.png"}
    for v in (1,2):
        assets=snap["caches"].get("arq-b2-shell-"+str(v),{})
        assert set(assets)==paths, (label,v,"cache allowlist")
        for path in sorted(paths):
            r=ctx.request.get(origin+path+"?shell="+str(v))
            assert r.ok and hashlib.sha256(r.body()).hexdigest()==assets[path]["sha256"], (label,v,path,"hash")
            assert b"SYNTH_NARRATIVE_" not in r.body(), (label,v,path,"protected canary")
    print("R1 HASH PASS "+label+" 18/18 exact versioned bytes; two neutral allowlists",flush=True)
