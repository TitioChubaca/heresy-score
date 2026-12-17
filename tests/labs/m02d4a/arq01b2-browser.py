"""Real Edge integrated lab, synthetic credentials from stdin only."""
import json, sys, time, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from arq01c2r1_diag import attach, snapshot, await_activation, verify_caches

c = json.load(sys.stdin)
origin, profile, captures = c["origin"], c["profile"], Path(c["captures"])
book = "flight-of-the-eisenstein"
other = "fulgrim"
future = "SYNTH_NARRATIVE_" + book + "_2"
def check(value, msg):
    assert value, msg

with sync_playwright() as p:
    def launch():
        ctx = p.chromium.launch_persistent_context(profile, channel="msedge", headless=True, service_workers="allow", viewport={"width":390,"height":844}, args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
        return ctx
    def control(ctx, data):
        r = ctx.request.post(origin+"/test-control", data=data, headers={"x-lab-control":c["control"]})
        check(r.ok, "control")
    def page_open(ctx):
        page=ctx.new_page()
        page.goto(origin+"/demo",wait_until="load")
        page.wait_for_function("()=>(!!window.arq)")
        return page
    def connect(page, owner, key):
        check(page.evaluate("([owner,key])=>arq.connect(owner,key)",[owner,key]),"connect")
    def package(page,n,k,b=book):
        return page.evaluate("([b,n,k])=>arq.resource(b,n,k)",[b,n,k])
    def frame(page):
        page.evaluate("arq.openView()")
        page.wait_for_function("()=>(arq.ready())")
        f=page.frame_locator("iframe")
        f.locator("#main h1").first.wait_for()
        return f
    def sw_version(page):
        return page.evaluate("""()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[ch.port2])})""")
    def scan(page):
        return page.evaluate("""async()=>{let result=[];for(const name of await caches.keys()){const cache=await caches.open(name);for(const req of await cache.keys()){const r=await cache.match(req);result.push(await r.text())}}return result.join(' ')}""")
    ctx=launch()
    try:
        page=page_open(ctx)
        connect(page,"synthetic-b",c["tokenB"])
        check(page.evaluate("arq.snapshot().books[0].prefix")==0,"empty reader")
        check(not package(page,1,"narrative")["ok"],"locked narrative")
        check(package(page,1,"music")["ok"],"music before narrative")
        page.evaluate("arq.log(1,'synthetic completed')")
        check(page.evaluate("arq.snapshot().books[0].completedUnits")==1,"local progress")
        check(not package(page,1,"narrative")["ok"],"local completion does not unlock")
        check(page.evaluate("arq.push(1,null)")["ok"],"actual confirmed push")
        check(package(page,1,"narrative")["ok"],"authorized narrative")
        check(package(page,2,"music")["ok"],"next music")
        check(not package(page,2,"narrative")["ok"],"future denial")
        page.evaluate("arq.log(2,'synthetic unsynced')")
        check(page.evaluate("arq.snapshot().books[0].completedUnits")==2,"local progress distinct")
        check(page.evaluate("arq.snapshot().books[0].confirmed")==1,"confirmed distinct")
        page.evaluate("(b)=>arq.switchBook(b)",other)
        check(page.evaluate("arq.snapshot().activeId")==other,"book switch")
        check(not package(page,1,"narrative",other)["ok"],"book scope")
        page.evaluate("(b)=>arq.switchBook(b)",book)
        print("PASS browser same motor/identity/SQL, local vs confirmed, music vs narrative, book scope",flush=True)
        page.wait_for_function("()=>(navigator.serviceWorker.controller !== null)")
        check(sw_version(page)==1,"shell1 active")
        for width in [320,390,430,1440]:
            page.set_viewport_size({"width":width,"height":900})
            f=frame(page)
            check(f.locator("body").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"),"home overflow")
            check(future not in f.locator("body").inner_text(),"future in Home")
            page.screenshot(path=str(captures/f"home-{width}.png"),full_page=True)
            f.locator("#library").click()
            check(f.locator(".book-card").count()==3,"library 3 books")
            check(f.locator("body").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"),"library overflow")
            page.screenshot(path=str(captures/f"biblioteca-{width}.png"),full_page=True)
            for theme in ["gothic","neutral","archivum"]:
                f.locator("#theme").select_option(theme)
                check(f.locator("html").get_attribute("data-theme")==theme,"theme")
            f.locator("#library").click()
            # Untrusted messages cannot mutate host or frame from its own context.
            before=f.locator("body").inner_text()
            f.locator("body").evaluate("(e)=>window.postMessage({type:'arq-snapshot',nonce:location.hash.slice(1),seq:999,snapshot:{version:1,books:[]}},'*')")
            page.evaluate("""()=>{const f=document.querySelector('iframe'),nonce=f.srcdoc.match(/name="arq-nonce" content="([^"]+)"/)?.[1];f.contentWindow.postMessage({type:'arq-snapshot',nonce,seq:0,snapshot:{version:1,books:[]}},'*')}""")
            page.wait_for_timeout(100)
            check(f.locator("body").inner_text()==before,"frame self message rejected")
            page.evaluate("window.postMessage({type:'arq-ready',nonce:'fake'},'*')")
            page.evaluate("arq.closeView()")
            check(page.locator("iframe").count()==0,"overlay closes")
        check(page.evaluate("arq.snapshot().books[0].completedUnits")==2,"view has no effects")
        f=frame(page)
        page.evaluate("()=>{const f=document.querySelector('iframe');f.src='/view?shell=1#wrong';f.removeAttribute('srcdoc')}")
        page.wait_for_function("()=>(!document.querySelector('iframe'))")
        print("PASS responsive Home/Library 320/390/430/1440, three themes, hostile messages and navigation, reversible",flush=True)
        # Scan neutral routes and SW cache, including direct anonymous protected access.
        public=["/demo","/demo.js","/view","/view.js","/theme.css","/manifest.json","/app.webmanifest","/demo-sw.js"]
        for route in public:
            r=ctx.request.get(origin+route);check(r.ok and future not in r.text() and "SYNTH_NARRATIVE_" not in r.text(),"public leak "+route)
        check("SYNTH_NARRATIVE_" not in scan(page),"shell cache leak")
        r=ctx.request.post(origin+"/package",data={"book":book,"index":2,"kind":"narrative"})
        check(r.status==401 and future not in r.text(),"anonymous")
        # Old response from reader B after identity switch must never commit.
        control(ctx,{"delay":1000})
        page.evaluate("()=>{window.pendingResource=arq.resource('"+book+"',1,'narrative');return true}")
        page.wait_for_timeout(450)
        connect(page,"synthetic-a",c["token"])
        check(not page.evaluate("window.pendingResource")["ok"],"old response")
        connect(page,"synthetic-b",c["tokenB"])
        check(package(page,1,"narrative")["ok"],"recache after switch")
        check(package(page,2,"music")["ok"],"recache music")
        print("PASS no future canaries in shell, anonymous response, old identity response denied",flush=True)
    finally:
        ctx.close()
    ctx=launch()
    try:
        ctx.set_offline(True)
        page=page_open(ctx)
        page.wait_for_function("()=>(arq.offlineReady())")
        check(package(page,1,"narrative")["source"]=="offline","offline restart narrative")
        check(package(page,2,"music")["ok"],"offline music")
        check(not package(page,2,"narrative")["ok"],"offline never received")
        f=frame(page)
        check("2 / 17" in f.locator("body").inner_text(),"offline local projection")
        page.evaluate("arq.closeView()")
        # Tamper with one signed package and verify denial.
        page.evaluate("""()=>{const k='arq-b2-protected',s=JSON.parse(localStorage.getItem(k));for(const x of Object.values(s.packages)){x.signature='AAAA'}localStorage.setItem(k,JSON.stringify(s))}""")
        check(not package(page,1,"narrative")["ok"],"tampered signature")
        ctx.set_offline(False)
        connect(page,"synthetic-b",c["tokenB"])
        check(package(page,1,"narrative")["ok"],"recache")
        diag=attach(page,"B2")
        snapshot(page,"B2 before",sw_version(page))
        control(ctx,{"shell":2})
        page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
        activated=await_activation(page,40)
        observed=snapshot(page,"B2 after",sw_version(page))
        assert activated, "controllerchange and activation not observed"
        verify_caches(ctx,origin,observed,"B2")
        check(sw_version(page)==2 and page.evaluate("async()=> (await navigator.serviceWorker.getRegistration()).active?.state==='activated'"),"worker 2 active")
        check(page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-2');const r=await c.match('/demo.js');return !!r&&(await r.text()).includes('build="2"')}"""),"candidate cache shell2")
        page.close()
        page=page_open(ctx)
        print("UPDATE build",page.evaluate("arq.build"),"worker",sw_version(page),flush=True)
        page.wait_for_function("()=>(!!window.arq && arq.build==='2')",timeout=10000)
        page.wait_for_function("()=>(arq.offlineReady())")
        ctx.set_offline(True)
        page.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback'})")
        deadline=time.monotonic()+10
        while time.monotonic()<deadline:
            if page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control');const r=await c.match('/selected');return !!r&&await r.text()==='1'}"""):
                break
            page.wait_for_timeout(100)
        check(page.evaluate("""async()=>{const c=await caches.open('arq-b2-shell-control');const r=await c.match('/selected');return !!r&&await r.text()==='1'}"""),"rollback selected")
        page.close()
        page=page_open(ctx)
        print("ROLLBACK build",page.evaluate("arq.build"),"worker",sw_version(page),flush=True)
        page.wait_for_function("()=>(!!window.arq && arq.build==='1')",timeout=10000)
        page.wait_for_function("()=>(arq.offlineReady())")
        check(package(page,1,"narrative")["ok"],"offline rollback authorized")
        check(not package(page,2,"narrative")["ok"],"offline rollback denied")
        check("SYNTH_NARRATIVE_" not in scan(page),"rollback shell cache leak")
        ctx.set_offline(False)
        control(ctx,{"revoke":"synthetic-b"})
        check(not page.evaluate("arq.refresh()"),"reconcile revoked")
        check(not package(page,1,"narrative")["ok"],"revoked cache denied")
        print("PASS offline restart, signature tamper, actual SW update/rollback, revocation reconciliation",flush=True)
    finally:
        ctx.close()
print("ARQ01B2 BROWSER PASS 4/4",flush=True)
