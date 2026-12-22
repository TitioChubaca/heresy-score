"""Disposable Chromium/Edge profile, mobile viewport; no real app/remote service.
Run: python tools/legion-reader/browser.py [CHROMIUM_EXECUTABLE]
Requires Python Playwright + installed browser. Starts its own loopback server.
"""
import json, os, pathlib, socket, subprocess, sys, tempfile, time, urllib.request
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[2]
KEY = "hs-archivum-020"
def check(label, predicate):
    assert predicate, label
    print("PASS", label, flush=True)
def state(page):
    return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))", KEY)
def click(page, name):
    page.get_by_role("button", name=name, exact=True).click()
def reading(page):
    click(page, "Continuar leitura")
    expect(page.get_by_label("Unidade de leitura")).to_be_visible()
def worker(page, expected):
    page.wait_for_function("() => !!navigator.serviceWorker.controller")
    last=None
    deadline=time.monotonic()+20
    while time.monotonic()<deadline:
        try:
            last=page.evaluate("""async()=>{const c=new MessageChannel();return await new Promise((res,rej)=>{c.port1.onmessage=e=>res(e.data);navigator.serviceWorker.controller.postMessage({type:'version'},[c.port2]);setTimeout(()=>rej(Error('worker timeout')),2000)})}""")
            if last==expected: return
        except Exception as exc: last=str(exc)
        page.wait_for_timeout(300)
    raise AssertionError(f"worker expected {expected}, last observation {last}")
def main():
    with tempfile.TemporaryDirectory(prefix="hs-legion-browser-") as temp, sync_playwright() as p:
        tmp=pathlib.Path(temp); build=tmp/"build"; version=tmp/"version"; version.write_text("1")
        subprocess.run(["node",str(ROOT/"tools/legion-reader/build.js"),str(build)],check=True)
        with socket.socket() as s:
            s.bind(("127.0.0.1",0));port=s.getsockname()[1]
        origin=f"http://127.0.0.1:{port}"; url=origin+"/index.html"
        process=subprocess.Popen(["node",str(ROOT/"tools/legion-reader/serve.js"),str(build),str(port),"@"+str(version)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
        ctx=None
        try:
            for _ in range(80):
                try:
                    with urllib.request.urlopen(url,timeout=1) as r: assert r.status==200
                    break
                except OSError: time.sleep(.1)
            else: raise RuntimeError("server not started")
            browser_args={"headless":True,"args":["--disable-background-networking","--no-first-run"]}
            if len(sys.argv)>1: browser_args["executable_path"]=sys.argv[1]
            elif os.name=="nt":
                edge=pathlib.Path(os.environ.get("ProgramFiles(x86)","C:/Program Files (x86)"))/"Microsoft/Edge/Application/msedge.exe"
                if edge.exists(): browser_args["executable_path"]=str(edge)
            # New profile, never browser's real data. Android Chrome UA/device emulation only.
            device={k:v for k,v in p.devices["Pixel 7"].items() if k!="default_browser_type"}
            profile=tmp/"profile"
            ctx=p.chromium.launch_persistent_context(str(profile),**browser_args,**device,accept_downloads=True)
            page=ctx.pages[0]; errors=[]; external=[]; nonnetwork=[]
            def observe(req):
                if req.url.startswith(origin+"/"):return
                u=urlsplit(req.url)
                if u.scheme in ("http","https","ws","wss"):external.append((u.scheme,u.netloc,req.resource_type))
                else:nonnetwork.append((u.scheme,req.resource_type))
            ctx.on("request",observe)
            page.on("pageerror",lambda exc:errors.append(str(exc)))
            page.goto(url);worker(page,1)
            expect(page.get_by_text("Legion",exact=True).first).to_be_visible()
            check("installed service worker generation 1; 93 structure",state(page) is None)
            page.evaluate("localStorage.setItem('heresy-score-v01','synthetic-legacy-canary')")
            click(page,"Biblioteca");expect(page.get_by_text("Legion",exact=True).first).to_be_visible()
            check("4 books visible, mobile no overflow",page.locator(".book-card").count()==4 and page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
            if os.environ.get("HS_LEGION_CAPTURE_DIR"): page.screenshot(path=str(pathlib.Path(os.environ["HS_LEGION_CAPTURE_DIR"])/"library.png"),full_page=True)
            click(page,"Início");reading(page)
            page.get_by_label("Unidade de leitura").select_option("p1-ch03")
            check("26 unit options",page.get_by_label("Unidade de leitura").locator("option").count()==26)
            two=ctx.new_page();two.goto(url);reading(two)
            # Only one action even with double click plus stale second tab.
            page.locator('[data-command="start"]').evaluate("(b)=>{b.click();b.click()}")
            expect(page.get_by_role("button",name="Pausar",exact=True)).to_be_enabled()
            check("one command persisted",state(page)["revision"]==1)
            link=page.get_by_role("link",name="Abrir no Spotify ↗")
            expect(link).to_have_attribute("href","https://open.spotify.com/playlist/2RIbcZaWryxP2kKw4GhEi0")
            expect(link).to_have_attribute("rel","noopener noreferrer")
            # Capture navigation inside a disposable page without contacting Spotify.
            page.evaluate("""document.querySelector(".spotify-link").addEventListener("click",e=>{e.preventDefault();document.body.dataset.target=e.currentTarget.href})""")
            link.click()
            check("correct external destination",page.locator("body").get_attribute("data-target")==link.get_attribute("href"))
            expect(two.get_by_text("Escrita bloqueada",exact=True)).to_be_visible()
            check("stale tab cannot start",two.get_by_role("button",name="Iniciar",exact=True).count()==0)
            page.wait_for_timeout(1200);click(page,"Pausar")
            expect(page.get_by_role("button",name="Retomar",exact=True)).to_be_enabled()
            paused=state(page);check("pause persisted",paused["reading"]["active"]["paused"] and paused["revision"]==2)
            if os.environ.get("HS_LEGION_CAPTURE_DIR"): page.screenshot(path=str(pathlib.Path(os.environ["HS_LEGION_CAPTURE_DIR"])/"reading.png"),full_page=True)
            two.close()
            # PWA offline reload + complete browser shutdown/restart, paused session must remain.
            ctx.set_offline(True);page.reload();reading(page)
            expect(page.get_by_role("button",name="Retomar",exact=True)).to_be_enabled()
            check("offline reload preserved pause",state(page)==paused)
            ctx.close();ctx=p.chromium.launch_persistent_context(str(profile),**browser_args,**device,accept_downloads=True,offline=True)
            ctx.on("request",observe)
            page=ctx.pages[0];page.on("pageerror",lambda exc:errors.append(str(exc)));page.goto(url);reading(page)
            expect(page.get_by_role("button",name="Retomar",exact=True)).to_be_enabled()
            check("offline browser restart preserved state",state(page)==paused)
            page.on("dialog",lambda d:d.accept())
            click(page,"Retomar");page.wait_for_timeout(1100);click(page,"Concluir")
            expect(page.get_by_label("Notas da unidade")).to_be_visible()
            page.get_by_label("Intensidade da trilha").select_option("Adequada")
            page.get_by_label("Notas da unidade").fill("Nota sintética <b>não HTML</b>");click(page,"Salvar notas")
            expect(page.get_by_text("Nota sintética <b>não HTML</b>",exact=True)).to_be_visible()
            page.wait_for_function("(key)=>JSON.parse(localStorage.getItem(key)).revision===5",arg=KEY)
            complete=state(page);check("offline finish and note",complete["revision"]==5 and complete["reading"]["done"]["4"]["cloudSynced"] is False)
            check("feedback saved",complete["reading"]["done"]["4"]["intensity"]=="Adequada")
            click(page,"Reabrir leitura");click(page,"Cancelar sessão")
            expect(page.get_by_label("Notas da unidade")).to_be_visible()
            check("cancel restores evidence",state(page)["reading"]["done"]==complete["reading"]["done"])
            page.get_by_label("Unidade de leitura").select_option("p2-ch03");click(page,"Iniciar");click(page,"Concluir");expect(page.get_by_label("Notas da unidade")).to_be_visible()
            expect(page.locator(".spotify-link")).to_have_count(0)
            check("same chapter number in different parts distinct",set(state(page)["reading"]["done"])=={"4","16"})
            click(page,"Biblioteca");page.locator('[data-book="fulgrim"]').click()
            expect(page.get_by_label("Unidade de leitura")).to_be_visible()
            click(page,"Iniciar");click(page,"Concluir");expect(page.get_by_label("Notas da unidade")).to_be_visible();click(page,"Biblioteca");page.locator('[data-book="legion"]').click()
            expect(page.get_by_label("Unidade de leitura")).to_be_visible()
            check("book isolation",set(state(page)["reading"]["books"]["legion"]["done"])=={"4","16"} and set(state(page)["reading"]["books"]["fulgrim"]["done"])=={"1"})
            click(page,"Backup")
            with page.expect_download() as download: click(page,"Exportar backup")
            backup=tmp/"backup.json";download.value.save_as(str(backup));check("exact backup",json.loads(backup.read_text(encoding="utf-8"))==state(page))
            expect(page.get_by_role("button",name="Restaurar em perfil vazio")).to_be_disabled()
            check("occupied restoration blocked",True)
            # Update while paused. Version selection is controlled by operator file, not HTTP routes.
            click(page,"Início");reading(page);page.get_by_label("Unidade de leitura").select_option("p1-ch04");click(page,"Iniciar");click(page,"Pausar")
            expect(page.get_by_role("button",name="Retomar",exact=True)).to_be_enabled()
            before=state(page);ctx.set_offline(False);version.write_text("2")
            page.evaluate("async()=>{await (await navigator.serviceWorker.getRegistration()).update()}")
            page.wait_for_function("""async()=> (await caches.keys()).includes("hs-archivum-020-shell-2")""")
            page.wait_for_function("""async()=>{const r=await navigator.serviceWorker.getRegistration();return !r.installing&&r.active?.state==='activated'}""",timeout=15000)
            worker(page,2);page.reload();expect(page.get_by_text("Archivum 0.20 · Local · 2",exact=True)).to_be_visible()
            check("v1 -> v2 preserved paused session + history",state(page)==before)
            ctx.set_offline(True);page.locator(".pwa-status summary").click();click(page,"Retornar à geração 1")
            page.wait_for_function("""async()=>{const c=await caches.open("hs-archivum-020-shell-control"),r=await c.match("/selected");return r&&await r.text()==="1"}""")
            page.reload();expect(page.get_by_text("Archivum 0.20 · Local · 1",exact=True)).to_be_visible()
            check("v2 -> v1 offline rollback preserved state",state(page)==before)
            check("legacy key untouched",page.evaluate("localStorage.getItem('heresy-score-v01')")=="synthetic-legacy-canary")
            print("Non-loopback network origins:",external,flush=True);print("Non-network request schemes:",sorted(set(nonnetwork)),flush=True);check("no outbound app requests",not external);check("only expected non-network schemes",all(s in ("about","data","blob","chrome-error") for s,_ in nonnetwork))
            check("no page JS errors",not errors)
            # Restore in separate disposable browser profile, no real data.
            ctx.close();ctx=p.chromium.launch_persistent_context(str(tmp/"restore-profile"),**browser_args,**device,accept_downloads=True)
            ctx.on("request",observe);page=ctx.pages[0];page.on("pageerror",lambda exc:errors.append(str(exc)));page.goto(url);click(page,"Backup");page.get_by_label("Backup local compatível").set_input_files(str(backup))
            page.on("dialog",lambda d:d.accept());click(page,"Restaurar em perfil vazio");page.wait_for_function("(key)=>localStorage.getItem(key)!==null",arg=KEY)
            check("backup restored into blank profile without conversion",state(page)==json.loads(backup.read_text(encoding="utf-8")))
            check("no outbound or JS errors during restore",not external and not errors)
            print("BROWSER PASS — Android device emulation, not physical Android/PWA installation",flush=True)
        finally:
            if ctx: ctx.close()
            process.terminate()
            try: process.wait(timeout=10)
            except subprocess.TimeoutExpired: process.kill();process.wait()

if __name__=="__main__": main()
