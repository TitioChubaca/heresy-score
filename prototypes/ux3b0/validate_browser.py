from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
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
  page.goto(f'http://127.0.0.1:{server.server_port}/prototypes/ux3b0/index.html')
  page.locator('[data-page=library]').click()
  assert page.locator('.collection h2').first.text_content()=='Horus Heresy'
  for theme in ('archivum','gothic','neutral'):
   before=page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')
   page.locator('#theme').select_option(theme)
   assert page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')==before
   for mode in ('covers','list','shelf'):
    page.locator('[data-mode='+mode+']').click()
    assert page.locator('.book').count()==7
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.evaluate("""()=>HSPrototype.setSnapshot({version:1,books:[{id:'test',title:'Synthetic',author:'Test',series:'Test',order:45,status:'new',progress:0,capabilities:{reading:true},archive:[{id:'locked',name:'BLOCKED',kind:'people',unlocked:false}]}]})""")
  assert page.locator('.book').count()==1
  assert 'BLOCKED' not in page.evaluate('JSON.stringify(HSPrototype.getSnapshot())')
  page.locator('.book').click()
  page.locator('dialog [data-action=start]').click()
  assert page.locator('dialog').is_visible()
  assert page.locator('dialog').get_by_role('heading').text_content().startswith('A')
  assert page.evaluate('HSPrototype.getSnapshot().books[0].id')=='test'
  assert not errors and not failed and not outside,(errors,failed,outside)
  print('PASS browser '+str(w)+' themes=3 modes=3 injected snapshot preserved',flush=True)
  page.close()
 b.close()
server.shutdown()
