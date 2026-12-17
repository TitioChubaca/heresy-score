from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=root/'captures-ux3b2';out.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 for w in (320,390,430,1440):
  page=b.new_page(viewport={'width':w,'height':900},reduced_motion='reduce')
  page.set_default_timeout(5000)
  errors=[];failed=[];outside=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:failed.append(r.url) if r.status>=400 else None)
  page.on('request',lambda r:outside.append(r.url) if not r.url.startswith('http://127.0.0.1:') else None)
  page.add_init_script("""Object.defineProperty(window,'localStorage',{get(){throw Error('Storage access prohibited')}});Object.defineProperty(window,'sessionStorage',{get(){throw Error('Storage access prohibited')}});""")
  page.goto(f'http://127.0.0.1:{server.server_port}/prototypes/ux3b2/index.html')
  assert page.locator('.hero h1').text_content()=='Descent of Angels'
  assert page.locator('.hero [role=progressbar]').get_attribute('aria-valuenow')=='40'
  for theme in ('archivum','gothic','neutral'):
   page.locator('[data-page=home]').click()
   before=page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')
   page.locator('#theme').select_option(theme)
   assert page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')==before
   assert page.locator('.hero [data-action=continue]').is_disabled()
   page.screenshot(path=str(out/f'{w}-{theme}-home.png'),full_page=True)
   page.locator('[data-page=library]').click()
   for mode in ('covers','list','shelf'):
    page.locator('[data-mode='+mode+']').click()
    assert page.locator('.book').count()==4
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.screenshot(path=str(out/f'{w}-{theme}-{mode}.png'))
   page.locator('[data-detail=descent-of-angels]').click()
   assert page.locator('dialog [data-action=continue]').is_disabled()
   page.locator('dialog [data-close]').click()
   assert page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')==before
  page.locator('#collection').select_option('synthetic-other')
  assert page.locator('html').get_attribute('data-theme')=='neutral'
  assert page.locator('.book').count()==1
  page.locator('#theme').select_option('gothic')
  page.locator('#collection').select_option('horus-heresy')
  assert page.locator('html').get_attribute('data-theme')=='neutral'
  page.locator('#theme').select_option('archivum')
  page.locator('#collection').select_option('synthetic-other')
  assert page.locator('html').get_attribute('data-theme')=='gothic'
  assert page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')==before
  page.locator('#collection').select_option('all')
  page.locator('[data-page=archive]').click()
  assert page.locator('.art-card').count()==1
  page.locator('[data-tab=world]').click()
  assert page.locator('.art-card').count()==1
  assert 'SYNTH_BLOCKED' not in page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')
  for scenario in ('done','new','historical','reading'):
   page.locator('[data-page=settings]').click()
   page.locator('#scenario').select_option(scenario)
   assert page.evaluate('HSPrototype.getSnapshot().books.length')==4
   if scenario=='done': assert page.locator('.hero [role=progressbar]').get_attribute('aria-valuenow')=='100'
   if scenario=='new': assert page.evaluate("HSPrototype.getSnapshot().books.find(b=>b.id==='descent-of-angels').status")=='new'
   if scenario=='historical': assert page.evaluate("HSPrototype.getSnapshot().books.find(b=>b.id==='fulgrim').progress===null")
  assert not errors and not failed and not outside,(errors,failed,outside)
  print('PASS '+str(w)+' themes, modes, readonly, storage denied, blocked entries absent',flush=True)
  page.close()
 b.close()
server.shutdown()
