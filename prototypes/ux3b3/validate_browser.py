from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[2]
out=root/'captures-final-ux3b3';out.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
slug='descent-of-angels'
fixture={'schemaVersion':4,'activeBookSlug':slug,'books':{slug:{'done':{str(i):{'minutes':1} for i in range(1,11)},'active':{'chapter':11,'paused':True,'elapsedMs':12345,'startedAt':1700000000000,'trackFeedback':[]}}},'spotify':{'clientId':'synthetic','trackCache':{}},'cloud':{'userDisabled':True,'enabled':False,'token':'SYNTHETIC'}}
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 for w in (320,390,430,1440):
  ctx=b.new_context(viewport={'width':w,'height':900},reduced_motion='reduce',service_workers='block')
  remote=[];errors=[]
  def route(r):
   if r.request.url.startswith(url):r.continue_()
   else:remote.append(r.request.url);r.abort()
  ctx.route('**/*',route)
  page=ctx.new_page();page.set_default_timeout(7000)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""if(window===top){const d=JSON.parse(%s);localStorage.setItem('heresy-score-v01',JSON.stringify(d));window.__writes=[];const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){window.__writes.push(k);return s.call(this,k,v)}}""" % json.dumps(json.dumps(fixture)))
  page.goto(url);page.wait_for_timeout(1200)
  assert page.locator('#hsUx3b3Panel').is_hidden()
  assert page.evaluate("state.activeBookSlug==='descent-of-angels' && state.active.paused===true")
  before=page.evaluate('JSON.stringify(state)')
  disk=page.evaluate("localStorage.getItem('heresy-score-v01')")
  n=page.evaluate('__writes.length');r=len(remote)
  page.screenshot(path=str(out/f'{w}-legacy.png'))
  page.locator('#menuBtn').click()
  page.locator('#hsUx3b3Toggle').click()
  f=page.frame_locator('#hsUx3b3Panel iframe')
  f.locator('.hero h1').wait_for()
  assert f.locator('.hero h1').text_content()=='Descent of Angels'
  assert f.locator('.hero [role=progressbar]').get_attribute('aria-valuenow')=='40'
  for theme in ('archivum','gothic','neutral'):
   f.locator('[data-page=home]').click()
   f.locator('#theme').select_option(theme)
   page.screenshot(path=str(out/f'{w}-{theme}-home.png'))
   f.locator('[data-page=library]').click()
   for mode in ('covers','list','shelf'):
    f.locator('[data-mode='+mode+']').click()
    assert f.locator('.book').count()==3
    page.screenshot(path=str(out/f'{w}-{theme}-{mode}.png'))
  page.evaluate("state.books['descent-of-angels'].done[12]={minutes:1}")
  f.locator('[data-page=home]').click()
  f.locator('.hero [aria-valuenow="44"]').wait_for()
  page.evaluate("delete state.books['descent-of-angels'].done[12]")
  f.locator('.hero [aria-valuenow="40"]').wait_for()
  page.locator('#hsUx3b3Panel > button').click()
  assert page.locator('#hsUx3b3Panel').is_hidden()
  assert page.evaluate('JSON.stringify(state)')==before
  assert page.evaluate("localStorage.getItem('heresy-score-v01')")==disk
  assert page.evaluate('__writes.length')==n
  assert len(remote)==r,(remote[r:])
  assert not errors,errors
  print('PASS',w,'no writes, no additional remote requests, session unchanged',flush=True)
  ctx.close()
 b.close()
server.shutdown()
