"""Mobile integration against intercepted Spotify responses. Deny every external request."""
import base64
import hashlib
import json
import pathlib
import socket
import subprocess
import sys
import tempfile
import time
from urllib.parse import parse_qs, urlsplit, urlencode
from playwright.sync_api import sync_playwright, expect
from browser import click, reading, state, run_mobile

ROOT = pathlib.Path(__file__).resolve().parent
PLAYLIST = "A" * 22
URI = "spotify:playlist:" + PLAYLIST
TRACK = "spotify:track:" + "B" * 22


LISTS = {
    5: ("2jfRvtEJhRVRE80FesUinY", 13),
    6: ("0FBFOlTm2DXRplGmkLNxcG", 12),
    7: ("2KN1IVRhrJKFjxCmO3uKKr", 17),
    8: ("3N3sH9nZgrUK2M3iefjPRB", 9),
}


def exercise(browser, url, tmp):
    context = browser.new_context(viewport={"width": 384, "height": 824}, service_workers="block")
    page = context.new_page()
    page.set_default_timeout(7000)
    errors, writes = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    device = {"id": "phone", "name": "Aparelho sintético", "is_active": True, "is_restricted": False}
    player = {"device": device, "context": None, "is_playing": False, "progress_ms": 3200,
              "item": {"name": "Teste A", "duration_ms": 180000, "uri": TRACK, "artists": [{"name": "Artista"}]}}
    auth = {}
    reject = 0
    observed = True

    def intercept(route):
        req = route.request
        u = urlsplit(req.url)
        if req.url.startswith(url.removesuffix("index.html")):
            return route.continue_()
        if u.hostname == "open.spotify.com" and u.path in ["/playlist/2RIbcZaWryxP2kKw4GhEi0", *["/playlist/"+key for key, _ in LISTS.values()]]:
            return route.fulfill(body="<title>Isolated handoff</title>", content_type="text/html")
        if u.hostname == "accounts.spotify.com" and u.path == "/authorize":
            q = parse_qs(u.query)
            assert q["redirect_uri"] == [url] and q["code_challenge_method"] == ["S256"]
            assert "playlist-modify" not in q["scope"][0]
            auth.update(q)
            target = url + "?" + urlencode({"code": "fake", "state": q["state"][0]})
            return route.fulfill(status=302, headers={"Location": target})
        if u.hostname == "accounts.spotify.com" and u.path == "/api/token":
            q = parse_qs(req.post_data)
            challenge = base64.urlsafe_b64encode(hashlib.sha256(q["code_verifier"][0].encode()).digest())
            assert challenge.decode().rstrip("=") == auth["code_challenge"][0]
            return route.fulfill(json={"access_token": "synthetic-access", "expires_in": 3600})
        if u.hostname != "api.spotify.com" or req.headers.get("authorization") != "Bearer synthetic-access":
            errors.append(u.hostname)
            return route.abort()
        if req.method == "GET" and u.path == "/v1/me/player/devices":
            return route.fulfill(json={"devices": [device, {"id":"skip","name":"Restrito","is_restricted":True}]})
        if req.method == "GET" and u.path == "/v1/me/player":
            return route.fulfill(json=player)
        if req.method == "GET" and u.path in ["/v1/playlists/" + key + "/items" for key in (PLAYLIST,LISTS[5][0])]:
            return route.fulfill(json={"items": [{"item": {"uri": TRACK, "name": "Teste A", "duration_ms": 180000}}]})
        if req.method == "GET" and u.path == "/v1/me/playlists":
            return route.fulfill(json={"items": [{"name": "Lista pessoal", "id": PLAYLIST}]})
        if u.path == "/v1/me/player/seek":
            assert req.method == "PUT" and parse_qs(u.query)["device_id"] == ["phone"]
            player["progress_ms"] = int(parse_qs(u.query)["position_ms"][0])
            return route.fulfill(status=204)
        action = u.path.split("/")[-1]
        if u.path != "/v1/me/player/" + action or action not in ["play", "pause", "next", "previous"]:
            errors.append(u.path)
            return route.abort()
        assert u.query == "device_id=phone"
        assert req.method == ("PUT" if action in ["play", "pause"] else "POST")
        body = json.loads(req.post_data) if req.post_data else None
        writes.append((action, body))
        if reject:
            return route.fulfill(status=reject)
        if observed:
            if body:
                player["context"] = {"uri": body["context_uri"]}
            player["is_playing"] = action != "pause"
        return route.fulfill(status=204)

    context.route("**/*", intercept)
    page.goto(url + "?code=invalid&state=invalid")
    expect(page.locator(".music-result")).to_contain_text("não concluída")
    assert not auth
    unit = page.get_by_label("Unidade de leitura")
    for chapter, (identifier, count) in LISTS.items():
        unit.select_option(f"p2-ch{chapter:02}")
        expect(page.locator(".spotify-link")).to_have_count(0)
        unit.select_option(f"p1-ch{chapter:02}")
        link = "https://open.spotify.com/playlist/" + identifier
        expect(page.locator(".spotify-link")).to_have_attribute("href", link)
        expect(page.locator(".catalog-status")).to_have_text(f"{count} faixas · seleção provisória")
        with context.expect_page() as popup:
            click(page, "Iniciar e abrir Spotify ↗")
        tab = popup.value
        tab.wait_for_load_state()
        assert tab.url == link and tab.title() == "Isolated handoff"
        assert state(page)["reading"]["active"]["chapter"] == chapter + 1
        tab.close()
        page.bring_to_front()
        expect(page.locator(".music-position")).to_have_count(0)
        click(page, "Pausar")
        expect(page.get_by_role("button", name="Retomar", exact=True)).to_be_visible()
        page.reload()
        reading(page)
        expect(page.locator(".spotify-link")).to_have_attribute("href", link)
        with context.expect_page() as popup:
            click(page, "Retomar e abrir Spotify ↗")
        tab = popup.value
        tab.wait_for_load_state()
        assert tab.url == link and not state(page)["reading"]["active"]["paused"]
        tab.close()
        click(page, "Pausar")
        click(page, "Cancelar sessão")
        expect(unit).to_be_enabled()
    unit.select_option("p1-ch09")
    expect(page.locator(".spotify-link")).to_have_count(0)
    assert not state(page)["reading"]["done"] and not writes
    print("PASS 4 exact Legion links/counts, 8 isolated handoffs, reload, no Part II or I/9 fallback")
    unit.select_option("p2-ch03")
    page.get_by_text("Conexão Spotify", exact=True).click()
    page.get_by_label("Client ID público").fill("1" * 32)
    click(page, "Autorizar no Spotify")
    status = page.locator(".music-result")
    expect(status).to_contain_text("Spotify conectado")
    expect(unit).to_have_value("p2-ch03")
    for chapter,(identifier,count) in LISTS.items():
        unit.select_option(f"p1-ch{chapter:02}")
        expect(page.locator(".catalog-status")).to_contain_text(f"{count} faixas")
        click(page,"Iniciar + tocar")
        expect(status).to_contain_text("Tocando")
        assert writes[-1]==("play",{"context_uri":"spotify:playlist:"+identifier,"offset":{"position":0},"position_ms":0})
        click(page,"Pausar")
        expect(status).to_contain_text("Em pausa")
        assert state(page)["reading"]["active"]["lastSpotifyProgress"]["playlistId"]==identifier
        if chapter==5:
            click(page,"Retomar leitura no ponto salvo")
            expect(status).to_contain_text("Posição não verificável")
            assert len(writes)==2
            click(page,"Pausar")
            expect(status).to_contain_text("já está pausado")
        click(page,"Cancelar sessão")
        expect(unit).to_be_enabled()
    assert len(writes)==8
    writes.clear()
    unit.select_option("p2-ch03")
    print("PASS four Connect contexts, saved playlist identity and mismatched count rejected")
    page.get_by_text("Vincular playlist desta unidade").click()
    page.get_by_label("Link ou URI da playlist Spotify").fill("https://open.spotify.com.evil.test/playlist/" + PLAYLIST)
    click(page, "Salvar vínculo")
    expect(status).to_contain_text("Use uma playlist")
    click(page, "Minhas playlists")
    page.get_by_role("button", name="Lista pessoal", exact=False).click()
    expect(page.locator(".spotify-link")).to_have_attribute("href", "https://open.spotify.com/playlist/" + PLAYLIST)
    print("PASS OAuth PKCE, invalid state, manual URL rejection, playlist picker")
    page.get_by_text("Aparelho · ativo no Spotify", exact=True).click()
    click(page, "Consultar aparelhos")
    click(page, "Aparelho sintético · ativo")
    expect(page.get_by_role("button",name="Restrito")).to_have_count(0)
    click(page, "Iniciar + tocar")
    expect(status).to_contain_text("Tocando")
    assert writes == [("play", {"context_uri": URI, "offset": {"position": 0}, "position_ms": 0})]
    click(page, "Avançar 30 s")
    expect(status).to_contain_text("00:00:33")
    click(page, "Voltar 30 s")
    expect(status).to_contain_text("00:00:03")
    page.get_by_label("Notas em andamento").fill("rascunho durante música")
    page.get_by_text("Marcar transição musical").click()
    click(page, "Começou ação / música calma")
    expect(status).to_contain_text("Transição registrada")
    restore = page.get_by_text("Retomar trilha no ponto da leitura", exact=True)
    restore.click()
    click(page, "Guardar posição atual")
    expect(status).to_contain_text("Ponto musical salvo")
    restore.click()
    player["context"] = {"uri": "spotify:playlist:other"}
    click(page, "Tocar ponto salvo")
    expect(status).to_contain_text("Tocando")
    assert writes[-1][1]["position_ms"] == 3200 and writes[-1][1]["context_uri"] == URI
    page.get_by_text("Avaliar faixa atual").click()
    click(page, "Faltou energia")
    expect(status).to_contain_text("Avaliação da faixa salva")
    player["progress_ms"] = 4200
    click(page, "Pausar")
    expect(status).to_contain_text("Em pausa")
    expect(page.get_by_label("Notas em andamento")).to_have_value("rascunho durante música")
    assert state(page)["reading"]["active"]["lastSpotifyProgress"]["positionMs"] == 4200
    player["context"] = {"uri":"spotify:playlist:other"}
    click(page, "Retomar leitura no ponto salvo")
    expect(status).to_contain_text("Tocando")
    assert writes[-2:] == [("pause", None), ("play", {"context_uri":URI, "offset":{"position":0}, "position_ms":4200})]
    player["context"] = {"uri": "spotify:playlist:other"}
    click(page, "Próxima")
    expect(status).to_contain_text("Nenhum comando")
    assert len(writes) == 4
    player["context"] = {"uri": URI}
    device["is_restricted"] = True
    click(page, "Anterior")
    expect(status).to_contain_text("sem restrições")
    assert len(writes) == 4
    device["is_restricted"] = False
    reject = 403
    click(page, "Próxima")
    expect(status).to_contain_text("recusado")
    assert len(writes) == 5
    reject, observed = 0, False
    click(page, "Pausar música")
    expect(status).to_contain_text("Sem confirmação")
    observed = True
    click(page, "Concluir")
    expect(status).to_contain_text("Em pausa")
    assert len(writes) == 7
    print("PASS start, track verdict, pause, resume, wrong context, restricted device, 403, unconfirmed 204, finish")
    page.get_by_label("Notas da unidade").fill("teste offline")
    page.get_by_label("Intensidade da trilha").select_option("Adequada")
    page.get_by_text("Avaliação detalhada").click()
    page.get_by_label("Pico",exact=True).select_option("Adequada")
    click(page, "Salvar notas")
    expect(page.locator(".history-note")).to_have_text("teste offline")
    click(page, "Reabrir leitura")
    expect(page.locator(".session-status")).to_contain_text("Pausada")
    assert state(page)["reading"]["active"]["lastSpotifyProgress"]["positionMs"] == 4200
    page.get_by_text("Conexão Spotify", exact=True).click()
    click(page, "Desconectar")
    page.reload()
    reading(page)
    assert state(page)["reading"]["active"]["chapter"] == 16
    expect(page.locator(".session-status")).to_contain_text("Pausada")
    click(page, "Retomar")
    click(page, "Concluir")
    expect(page.locator(".history-note")).to_have_text("teste offline")
    assert len(writes) == 7
    backup = state(page)
    record = backup["reading"]["done"]["16"]
    assert record["musicTelemetry"]["lastSpotifyProgress"]["positionMs"] == 4200
    assert record["sceneMarkers"][0]["kind"] == "need-action"
    assert record["peak"] == "Adequada"
    assert record["trackFeedback"][0]["uri"] == TRACK and record["intensity"] == "Adequada"
    assert "synthetic-access" not in json.dumps(backup)
    click(page, "Backup")
    with page.expect_download() as download:
        click(page, "Exportar backup")
    file = tmp / "test.json"
    download.value.save_as(file)
    assert json.loads(file.read_text()) == backup
    picker = page.get_by_label("Backup local compatível")
    legacy = {"schemaVersion": 4, "exportVersion": "reading-backup-v2", "books": {
        "fulgrim": {"done": {"3": {"notes": "sintético"}}}}}
    picker.set_input_files({"name":"historico.json","mimeType":"application/json","buffer":json.dumps(legacy).encode()})
    expect(page.get_by_role("status")).to_contain_text("Legado v4")
    expect(page.get_by_role("button", name="Restaurar em perfil vazio")).to_be_disabled()
    assert state(page) == backup
    extra=json.loads(json.dumps(backup))
    extra["reading"]["books"]["fulgrim"]["done"]["1"]=record
    for done in [extra["reading"]["books"]["legion"]["done"],extra["reading"]["done"]]:
        done["16"]["notes"]="do not replace"
    picker.set_input_files({"name":"second.json","mimeType":"application/json","buffer":json.dumps(extra,separators=(",",":"),ensure_ascii=False).encode()})
    click(page,"Recuperar conclusões ausentes")
    expect(page.get_by_role("status")).to_contain_text("1 conclusão recuperada")
    assert state(page)["reading"]["books"]["fulgrim"]["done"]["1"]==record
    assert state(page)["reading"]["done"]==backup["reading"]["done"]
    click(page,"Biblioteca")
    expect(page.locator(".book-time")).to_have_count(2)
    print("PASS same profile recovery preserves existing notes, updates library totals")
    page.evaluate("localStorage.clear()")  # disposable context only
    page.reload()
    click(page, "Backup")
    page.get_by_label("Backup local compatível").set_input_files(file)
    click(page, "Restaurar em perfil vazio")
    page.wait_for_function("()=>!!localStorage.getItem('hs-archivum-020')")
    assert state(page) == backup
    page.reload()
    reading(page)
    unit.select_option("p2-ch03")
    expect(page.locator(".spotify-link")).to_have_attribute("href", "https://open.spotify.com/playlist/" + PLAYLIST)
    unit.select_option("p1-ch03")
    assert PLAYLIST not in page.locator(".spotify-link").get_attribute("href")
    with context.expect_page(timeout=6000) as popup:
        click(page, "Iniciar e abrir Spotify ↗")
    tab = popup.value
    tab.wait_for_load_state()
    assert tab.title() == "Isolated handoff" and tab.evaluate("window.opener===null")
    tab.close()
    page.bring_to_front()
    click(page, "Pausar")
    click(page, "Cancelar sessão")
    expect(unit).to_be_enabled()
    assert set(state(page)["reading"]["done"]) == {"16"}
    unit.select_option(index=0)
    click(page, "Iniciar")
    click(page, "Concluir")
    page.get_by_text("Criar ficha pessoal nas notas", exact=True).click()
    for name, value in [("Personagem ou lugar","Testador"),("Grupo","Exemplo"),("Descrição sem spoilers","QA")]:
        page.get_by_label(name, exact=True).fill(value)
    click(page, "Inserir nas notas")
    click(page, "Salvar notas")
    page.get_by_text("Dramatis Personae e arquivo visual", exact=True).click()
    expect(page.locator(".cards")).to_contain_text("Testador")
    print("PASS recovery, feedback, backup, restore, chapter isolation, external handoff and return, personal cards")
    click(page, "Biblioteca")
    page.locator('[data-book="descent-of-angels"]').click()
    drawer = page.get_by_text("Dramatis Personae e arquivo visual", exact=True)
    drawer.click()
    expect(page.locator(".cards")).to_have_count(0)
    for i in range(4):
        unit.select_option(index=i)
        click(page, "Iniciar")
        click(page, "Concluir")
        expect(page.get_by_label("Notas da unidade")).to_be_visible()
    drawer.click()
    expect(page.locator(".cards article").first).to_be_visible()
    assert page.locator(".tile img").count() > 0
    page.get_by_label("Tipo de ficha").select_option(label="Com ilustração")
    page.get_by_role("button", name="Ampliar ilustração").first.click()
    expect(page.locator(".art-detail .tile img")).to_be_visible()
    click(page,"Fechar")
    page.get_by_label("Tipo de ficha").select_option(index=0)
    page.get_by_label("Buscar no arquivo").fill("Liderança da Ordem")
    expect(page.locator(".cards article")).to_have_count(2)
    page.get_by_label("Buscar no arquivo").fill("Luther")
    expect(page.locator(".cards article")).to_have_count(2)  # person plus unlocked relationship
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    context.set_offline(True)
    drawer.click()
    drawer.click()
    expect(page.locator(".cards article").first).to_be_visible()
    click(page, "Reabrir leitura")
    drawer.click()
    expect(page.locator(".tile img")).to_have_count(0)
    assert page.evaluate("localStorage.getItem('archivum-cards-v2:descent-of-angels')") is None
    context.set_offline(False)
    click(page,"Cancelar sessão")
    click(page,"Biblioteca")
    page.locator('[data-book="legion"]').click()
    unit.select_option("p1-ch05")
    click(page,"Iniciar")
    page.get_by_label("Notas em andamento").fill("preservada ao conectar")
    page.get_by_text("Conexão Spotify",exact=True).click()
    page.get_by_label("Client ID público").fill("1"*32)
    click(page,"Autorizar no Spotify")
    expect(status).to_contain_text("Spotify conectado")
    expect(page.get_by_label("Notas em andamento")).to_have_value("preservada ao conectar")
    assert state(page)["reading"]["active"]["chapter"]==6
    print("PASS active Legion I/5 draft survives authorization redirect")
    monitor=page.locator(".player-observation")
    assert monitor.count()==1
    saved_writes=len(writes)
    player["context"]={"uri":"spotify:playlist:"+LISTS[5][0]}
    player.update(is_playing=True,progress_ms=8700)
    draft=page.get_by_label("Notas em andamento")
    draft.fill("retorno preservado")
    page.evaluate("window.dispatchEvent(new Event('pageshow'))")
    expect(monitor).to_contain_text("Teste A")
    page.wait_for_function("()=>JSON.parse(localStorage.getItem('hs-archivum-020')).reading.active.lastSpotifyProgress?.positionMs===8700")
    expect(draft).to_be_focused()
    expect(draft).to_have_value("retorno preservado")
    player["context"]={"uri":"spotify:playlist:"+LISTS[6][0]}
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(monitor).to_contain_text("Outra lista")
    assert state(page)["reading"]["active"]["lastSpotifyProgress"]["positionMs"]==8700
    context.set_offline(True)
    expect(monitor).to_contain_text("Leitura preservada")
    context.set_offline(False)
    expect(monitor).to_contain_text("Outra lista")
    assert len(writes)==saved_writes
    click(page,"Pausar")
    expect(page.get_by_role("button", name="Retomar", exact=True)).to_be_visible()
    assert state(page)["reading"]["active"]["paused"]
    print("PASS pageshow, focus, offline and online preserve position and draft without playback writes")
    assert not errors, errors
    print("PASS mobile archive, visibility, search, original art, no external traffic")
    context.close()


def main():
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as playwright:
        tmp = pathlib.Path(folder)
        subprocess.run(["node", ROOT/"build.js", tmp/"app"], check=True)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        server = subprocess.Popen(["node", ROOT/"serve.js", tmp/"app", str(port)])
        try:
            browser = playwright.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,
                                                 args=["--disable-background-networking"])
            for _ in range(60):
                with socket.socket() as sock:
                    if sock.connect_ex(("127.0.0.1", port)) == 0:
                        break
                time.sleep(.1)
            exercise(browser, f"http://127.0.0.1:{port}/index.html", tmp)
            browser.close()
        finally:
            server.terminate()
            server.wait(timeout=10)


if __name__ == "__main__":
    run_mobile(main)
