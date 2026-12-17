"""Synthetic disposable browser; configuration received on stdin, never logs token."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

config = json.load(sys.stdin)
origin = config["origin"]
profile = Path(config["profile"])
with sync_playwright() as p:
    def launch():
        c = p.chromium.launch_persistent_context(str(profile), channel="msedge", headless=True, service_workers="block", args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--no-proxy-server"])
        c.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
        return c
    def open_page(c):
        page = c.new_page()
        page.goto(origin+"/lab", wait_until="load")
        page.evaluate("(token) => window.openArqDevice(token)", config["token"])
        return page
    c = launch()
    try:
        a = open_page(c)
        assert a.evaluate("typeof navigator.locks.request")== "function"
        a.evaluate("arqDevice.log()")
        b = open_page(c)
        a.evaluate("() => {window.job=arqDevice.push(); return true}")
        rb = b.evaluate("arqDevice.push()")
        ra = a.evaluate("window.job")
        assert not ra["ok"] and not rb["ok"], (ra, rb)
        pending = a.evaluate("arqDevice.pending()")
        assert len(pending)==1 and next(iter(pending.values()))["operationId"]
    finally:
        c.close()
    c = launch()
    try:
        page = open_page(c)
        assert page.evaluate("arqDevice.record().notes")=="browser synthetic"
        assert page.evaluate("arqDevice.push()")["code"]=="verification-required"
        assert page.evaluate("arqDevice.verify()")["ok"]
        assert page.evaluate("arqDevice.record().cloudSynced") is True
        assert page.evaluate("Object.keys(arqDevice.pending()).length")==0
    finally:
        c.close()
print("PASS real Edge two tabs, full browser restart, same receipt over HTTP")
