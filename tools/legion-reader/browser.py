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
    expect(page.locator(".reading-panel").first).to_be_visible()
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
            device.update(viewport={"width":384,"height":832},device_scale_factor=2.8125)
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
            check("installed service worker generation 1; 94 structure",state(page) is None)
            page.evaluate("localStorage.setItem('heresy-score-v01','synthetic-legacy-canary')")
            click(page,"Biblioteca");expect(page.get_by_text("Legion",exact=True).first).to_be_visible()
            check("4 books visible, mobile no overflow",page.locator(".book-card").count()==4 and page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
            if os.environ.get("HS_LEGION_CAPTURE_DIR"): page.screenshot(path=str(pathlib.Path(os.environ["HS_LEGION_CAPTURE_DIR"])/"library.png"),full_page=True)
            click(page,"Início");reading(page)
            page.get_by_label("Unidade de leitura").select_option("p1-ch03")
            check("27 unit options",page.get_by_label("Unidade de leitura").locator("option").count()==27)
            click(page,"Próximo capítulo")
            expect(page.locator(".spotify-link")).to_have_count(0)
            click(page,"Capítulo anterior")
            page.get_by_label("Tema").select_option("gothic")
            # Capture at the document level across transactional re-renders.
            page.evaluate("""document.addEventListener("click",e=>{
              if(e.target.matches(".spotify-link")){
                e.preventDefault();document.body.dataset.target=e.target.href;
                document.body.dataset.events=String(1+Number(document.body.dataset.events||0));
                document.body.dataset.saved=String(!!JSON.parse(localStorage.getItem("hs-archivum-020")).reading.active);
              }
            })""")
            two=ctx.new_page();two.goto(url);reading(two)
            # Only one action even with double click plus stale second tab.
            page.locator('.listen').evaluate("(b)=>{b.click();b.click()}")
            expect(page.get_by_role("button",name="Pausar",exact=True)).to_be_enabled()
            check("one command persisted",state(page)["revision"]==1)
            link=page.get_by_role("link",name="Abrir no Spotify")
            expect(link).to_have_attribute("href","https://open.spotify.com/playlist/2RIbcZaWryxP2kKw4GhEi0")
            expect(link).to_have_attribute("rel","noopener noreferrer")
            from urllib.parse import unquote
            native=page.locator(".android-link")
            target=native.get_attribute("href")
            assert target.startswith("intent://open.spotify.com/playlist/2RIbcZaWryxP2kKw4GhEi0#Intent;scheme=https;package=com.spotify.music;")
            check("Android intent targets the same list and HTTPS fallback",unquote(target.split("S.browser_fallback_url=")[1])==link.get_attribute("href")+";end")
            expect(page.locator("body")).to_have_attribute("data-events","1")
            check("combined start saved before Spotify handoff",page.locator("body").get_attribute("data-saved")=="true" and page.locator("body").get_attribute("data-target")==link.get_attribute("href"))
            click(page,"+30 s")
            expect(page.locator(".music-position")).to_contain_text("00:00:3")
            click(page,"Relógio")
            expect(page.locator(".music-position")).to_contain_text("00:00:0")
            page.get_by_label("Notas em andamento").fill("Rascunho no leitor")
            page.evaluate("scrollTo(0,0)")
            check("pause visible without scrolling",page.get_by_role("button",name="Pausar",exact=True).evaluate("(el)=>el.getBoundingClientRect().bottom<innerHeight-68 && el.getBoundingClientRect().top>=0"))
            check("reader fits narrow mobile viewport",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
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
            expect(page.get_by_label("Notas em andamento")).to_have_value("Rascunho no leitor")
            expect(page.get_by_label("Tema")).to_have_value("gothic")
            expect(page.get_by_role("button",name="Retomar e abrir Spotify")).to_be_visible()
            page.on("dialog",lambda d:d.accept())
            page.evaluate("""document.addEventListener("click",e=>{
              if(e.target.matches(".spotify-link")){e.preventDefault();document.body.dataset.resume=e.target.href}
            })""")
            click(page,"Retomar e abrir Spotify")
            expect(page.locator("body")).to_have_attribute("data-resume","https://open.spotify.com/playlist/2RIbcZaWryxP2kKw4GhEi0")
            click(page,"Biblioteca");click(page,"Leitura")
            expect(page.get_by_role("button",name="Pausar",exact=True)).to_be_visible()
            check("resume and return retained active session",not state(page)["reading"]["active"]["paused"])
            page.wait_for_timeout(1100);click(page,"Concluir")
            expect(page.get_by_label("Notas da unidade")).to_be_visible()
            expect(page.get_by_label("Notas da unidade")).to_have_value("Rascunho no leitor")
            page.get_by_label("Intensidade da trilha").select_option("Adequada")
            page.get_by_text("Avaliação detalhada").click()
            page.get_by_label("Transições",exact=True).select_option("Naturais")
            page.get_by_label("Duração da trilha").select_option("Curta")
            page.get_by_label("Notas da unidade").fill("Nota sintética <b>não HTML</b>");click(page,"Salvar notas")
            expect(page.get_by_text("Nota sintética <b>não HTML</b>",exact=True)).to_be_visible()
            page.wait_for_function("(key)=>JSON.parse(localStorage.getItem(key)).revision===5",arg=KEY)
            complete=state(page);check("offline finish and note",complete["revision"]==5 and complete["reading"]["done"]["4"]["cloudSynced"] is False)
            check("feedback saved",complete["reading"]["done"]["4"]["intensity"]=="Adequada")
            check("detailed feedback persisted",complete["reading"]["done"]["4"]["transitions"]=="Naturais" and complete["reading"]["done"]["4"]["length"]=="Curta")
            search=page.get_by_label("Buscar no histórico")
            search.fill("ausente")
            expect(page.locator(".history-row")).to_have_count(0)
            search.fill("sintetica")
            expect(page.locator(".history-row")).to_have_count(1)
            expect(page.locator(".history-summary")).to_be_visible()
            if os.environ.get("HS_LEGION_CAPTURE_DIR"): page.screenshot(path=str(pathlib.Path(os.environ["HS_LEGION_CAPTURE_DIR"])/"history.png"),full_page=True)
            click(page,"Reabrir leitura");click(page,"Cancelar sessão")
            expect(page.get_by_label("Notas da unidade")).to_be_visible()
            check("cancel restores evidence",state(page)["reading"]["done"]==complete["reading"]["done"])
            page.get_by_label("Unidade de leitura").select_option("p2-ch03");click(page,"Iniciar");click(page,"Concluir");expect(page.get_by_label("Notas da unidade")).to_be_visible()
            expect(page.locator(".spotify-link")).to_have_count(0)
            check("same chapter number in different parts distinct",set(state(page)["reading"]["done"])=={"4","17"})
            click(page,"Biblioteca");page.locator('[data-book="fulgrim"]').click()
            expect(page.get_by_label("Unidade de leitura")).to_be_visible()
            click(page,"Iniciar");click(page,"Concluir");expect(page.get_by_label("Notas da unidade")).to_be_visible();click(page,"Biblioteca");page.locator('[data-book="legion"]').click()
            expect(page.get_by_label("Unidade de leitura")).to_be_visible()
            check("book isolation",set(state(page)["reading"]["books"]["legion"]["done"])=={"4","17"} and set(state(page)["reading"]["books"]["fulgrim"]["done"])=={"1"})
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
            ctx.set_offline(True);page.locator(".pwa-status summary").click()
            page.evaluate("""async()=>{
                const cache=await caches.open('hs-archivum-020-shell-1');
                window.originalCSS=await cache.match('/theme.css');
                await cache.delete('/theme.css');
            }""")
            click(page,"Retornar à geração 1")
            expect(page.locator(".pwa-status p").first).to_contain_text("não confirmado",timeout=20000)
            expect(page.locator("body")).to_have_attribute("data-generation","2")
            check("incomplete rollback rejected without data loss",state(page)==before)
            page.evaluate("""async()=>{const cache=await caches.open('hs-archivum-020-shell-1');await cache.put('/theme.css',window.originalCSS)}""")
            click(page,"Retornar à geração 1")
            expect(page.get_by_text("Archivum 0.20 · Local · 1",exact=True)).to_be_visible(timeout=20000)
            expect(page.locator(".pwa-status p").first).to_contain_text("geração 1")
            page.wait_for_function("""async()=>{const c=await caches.open("hs-archivum-020-shell-control"),r=await c.match("/selected");return r&&await r.text()==="1"}""")
            page.reload();expect(page.get_by_text("Archivum 0.20 · Local · 1",exact=True)).to_be_visible()
            check("v2 -> v1 offline rollback preserved state",state(page)==before)
            check("legacy key untouched",page.evaluate("localStorage.getItem('heresy-score-v01')")=="synthetic-legacy-canary")
            print("Non-loopback network origins:",external,flush=True);print("Non-network request schemes:",sorted(set(nonnetwork)),flush=True);check("no outbound app requests",not external);check("only expected non-network schemes",all(s in ("about","data","blob","chrome-error") for s,_ in nonnetwork))
            check("no page JS errors",not errors)
            # Restore in separate disposable browser profile, no real data.
            ctx.close();ctx=p.chromium.launch_persistent_context(str(tmp/"restore-profile"),**browser_args,**device,accept_downloads=True)
            ctx.on("request",observe);page=ctx.pages[0];page.on("pageerror",lambda exc:errors.append(str(exc)));page.goto(url);click(page,"Backup");page.get_by_label("Backup local compatível").set_input_files(str(backup))
            page.on("dialog",lambda d:d.accept())
            # The writer commits before location.reload(). Reading localStorage
            # immediately can race destruction of the previous JS context.
            click(page,"Restaurar em perfil vazio")
            expect(page.locator(".hero [data-book='legion']")).to_be_visible(timeout=15000)
            check("backup restored into blank profile without conversion",state(page)==json.loads(backup.read_text(encoding="utf-8")))
            check("no outbound or JS errors during restore",not external and not errors)
            # Complete external-only pilot on the restored synthetic profile.
            worker(page,2)
            page.set_viewport_size({"width":360,"height":780})
            click(page,"Biblioteca")
            for theme in ("gothic","neutral","archivum"):
                page.get_by_label("Tema").select_option(theme)
                expect(page.locator("html")).to_have_attribute("data-theme",theme)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.get_by_text("Filtros e ordenação",exact=True).click()
            page.get_by_label("Filtrar por progresso").select_option("reading")
            expect(page.locator(".book-card")).to_have_count(2)
            page.get_by_label("Ordenar livros").select_option("progress")
            page.get_by_label("Coleção",exact=True).select_option("horus-heresy")
            click(page,"Estante")
            expect(page.locator(".spine")).to_have_count(2)
            page.get_by_text("Spotify · Legion",exact=True).click()
            page.get_by_label("Trilhas por capítulo").select_option("p1-ch07")
            expect(page.locator(".library-spotify a")).to_have_attribute("href","https://open.spotify.com/playlist/3GxL1oOUtCdlXbLhwzDlE0")
            assert state(page)["reading"]["active"] is None
            page.get_by_label("Trilhas por capítulo").select_option("p1-ch09")
            expect(page.locator(".library-spotify a")).to_have_count(0)
            click(page,"Lista")
            page.get_by_label("Pesquisar").fill("Legion")
            page.locator('[data-volume="7"] .cover').click()
            click(page,"Parte II")
            expect(page.get_by_label("Unidade de leitura")).to_have_value("p2-ch01")
            click(page,"Parte I")
            page.get_by_label("Unidade de leitura").select_option("p1-ch05")
            click(page,"Curadoria")
            expect(page.get_by_label("Comparar ritmo de leitura")).to_be_visible(timeout=15000)
            box=page.locator(".editorial")
            expect(box).to_contain_text("13 faixas em ordem conferida")
            expect(box).to_contain_text("Concluir escuta")
            page.get_by_label("Comparar ritmo de leitura").select_option(label="165 palavras/min")
            expect(box.locator(".balance")).to_contain_text("falta duração musical")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            print("PASS collection filters, shelf, part selection, direct Spotify and editorial evidence",flush=True)
            page.evaluate("""document.addEventListener('click',e=>{
              if(e.target.matches('.spotify-link')){
                e.preventDefault();document.body.dataset.opened=e.target.href;
              }
            })""")
            click(page,"Iniciar e abrir Spotify")
            expect(page.locator("body")).to_have_attribute("data-opened","https://open.spotify.com/playlist/2jfRvtEJhRVRE80FesUinY")
            page.evaluate("window.dispatchEvent(new Event('pageshow'))")
            page.get_by_label("Notas em andamento").fill("Teste sem conta")
            page.get_by_text("Anotar posição no Spotify",exact=True).click()
            page.get_by_label("Número da faixa").fill("14")
            page.get_by_label("Minuto e segundo").fill("02:09")
            assert not page.locator(".manual-point").evaluate("f=>f.checkValidity()")
            page.get_by_label("Número da faixa").fill("7")
            page.get_by_label("Avaliação da faixa").select_option("Encaixou")
            page.get_by_label("Nota sobre a faixa").fill("Cordas")
            click(page,"Salvar posição nas notas")
            expect(page.locator(".manual-summary")).to_contain_text("Faixa 7 · 02:09")
            click(page,"Pausar")
            expect(page.get_by_role("button",name="Retomar",exact=True)).to_be_enabled()
            ctx.set_offline(True)
            page.reload()
            reading(page)
            expect(page.locator(".manual-summary")).to_contain_text("Faixa 7 · 02:09")
            click(page,"Retomar")
            note=page.get_by_label("Notas em andamento")
            saved="Teste sem conta\nSpotify · Faixa 7 · 02:09 · Encaixou · Cordas"
            expect(note).to_have_value(saved)
            note.fill(saved+"\nSegunda nota")
            page.reload()
            reading(page)
            expect(note).to_have_value(saved+"\nSegunda nota")
            click(page,"Concluir")
            page.get_by_label("Intensidade da trilha").select_option("Adequada")
            click(page,"Backup")
            with page.expect_download() as exported: click(page,"Exportar backup")
            record=json.loads(exported.value.path().read_text(encoding="utf-8"))["reading"]["done"]["6"]
            assert record["intensity"]=="Adequada" and record["notes"]==saved+"\nSegunda nota"
            page.reload()
            click(page,"Leitura")
            expect(page.get_by_label("Unidade de leitura")).to_have_value("p1-ch05")
            expect(page.locator(".history-panel")).to_contain_text("Segunda nota")
            page.get_by_label("Livros do histórico").select_option("all")
            page.get_by_label("Buscar no histórico").fill("Fulgrim")
            expect(page.locator(".history-row")).to_have_count(1)
            page.get_by_label("Buscar no histórico").fill("Cordas")
            expect(page.locator(".history-row")).to_contain_text("Encaixou")
            click(page,"Curadoria")
            expect(page.locator(".review-body")).to_contain_text("13 faixas em ordem conferida")
            click(page,"Início")
            page.locator(".quick-chapters button").filter(has_text="08").click()
            expect(page.locator(".spotify-link")).to_have_attribute("href","https://open.spotify.com/playlist/4mddvxRoiHHj99CJ1OmD1P")
            assert page.evaluate("async()=> (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).every(r=>!r.url.includes('/archive/'))))).every(Boolean)")
            check("Legion I/5 external pilot, manual point, offline draft, ratings, history, backup and I/8 shortcut",not errors and not external)
            print("BROWSER PASS — Android device emulation, not physical Android/PWA installation",flush=True)
        finally:
            if ctx: ctx.close()
            process.terminate()
            try: process.wait(timeout=10)
            except subprocess.TimeoutExpired: process.kill();process.wait()

def run_mobile(suite):
    try:
        suite()
    except Exception as error:
        if os.environ.get("GITHUB_ACTIONS") == "true":
            # Expose source locations even when the log download is unavailable.
            # Never include page contents, response bodies or OAuth parameters.
            import traceback
            for frame in traceback.extract_tb(error.__traceback__):
                source = pathlib.Path(frame.filename).resolve()
                if source.parent == ROOT / "tools/legion-reader":
                    print(f"::error file={source.relative_to(ROOT)},line={frame.lineno}::{type(error).__name__} in {frame.name}", flush=True)
        raise

if __name__=="__main__": run_mobile(main)
