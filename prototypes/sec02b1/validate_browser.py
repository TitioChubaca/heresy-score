from pathlib import Path
import subprocess,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
proc=subprocess.Popen(['node',str(root/'run-lab.js')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
cfg=json.loads(proc.stdout.readline());url='http://127.0.0.1:'+str(cfg['port'])
def control(**v):
 proc.stdin.write(json.dumps(v)+'\n');proc.stdin.flush();assert proc.stdout.readline().strip()=='ACK'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(channel='msedge',headless=True)
  ctx=b.new_context(service_workers='allow');page=ctx.new_page();page.set_default_timeout(12000)
  page.goto(url);page.evaluate("navigator.serviceWorker.ready");page.wait_for_function('navigator.serviceWorker.controller!==null')
  def connect(who):assert page.evaluate('code=>lab.connect(code)',cfg[who])
  def get(n,k,book='synthetic-a'):return page.evaluate('x=>lab.get(...x)',[book,n,k])
  def status(n,k,expected,book='synthetic-a'):assert get(n,k,book)['status']==expected
  def keys():return page.evaluate('async()=>await caches.keys()')
  connect('a')
  assert get(1,'narrative')['status']==200
  assert get(1,'image')['status']==200
  assert get(2,'music')['value']['playlistKey']=='synthetic-a:2'
  status(2,'narrative',403);status(3,'narrative',403);status(3,'music',403)
  status(1,'music',403,'synthetic-b')
  for path in ['/origin.js','/run-lab.js','/content/synthetic-a/2/narrative?done=3','/public/sw.js']:
   assert ctx.request.get(url+path).status==404
  assert ctx.request.get(url+'/content/synthetic-a/1/narrative').status==401
  assert page.evaluate("""async()=>{const c=await caches.open('sec02b1-shell-1');const ks=await c.keys();return ks.length===4&&(await Promise.all(ks.map(async k=>(await c.match(k)).text()))).every(t=>!t.includes('SYNTH_PROTECTED_')&&!t.includes('SYNTH_IMAGE_')&&!t.includes('fake-1'))}""")
  page.evaluate("navigator.serviceWorker.controller.postMessage({type:'grant',unit:3})")
  status(3,'narrative',403)
  ctx.set_offline(True)
  assert get(2,'music')['source']=='offline';assert get(1,'narrative')['source']=='offline'
  status(3,'narrative',503)
  ctx.set_offline(False)
  control(grant={'done':[1,3],'reopened':[1],'paused':2,'images':[1]},reader='a',book='synthetic-a')
  status(1,'narrative',403);status(2,'music',403)
  control(grant={'done':[1],'paused':2,'images':[1]},reader='a',book='synthetic-a')
  control(configure={'delay':600})
  page.evaluate("()=>{window.pending=lab.get('synthetic-a',1,'narrative')}")
  connect('b')
  assert page.evaluate('pending')['status']==409
  control(configure={'delay':0})
  status(1,'narrative',403,'synthetic-b');status(1,'music',200,'synthetic-b');status(1,'music',403)
  assert 'SYNTH_PROTECTED_' not in page.evaluate("localStorage.getItem('sec02b1-authorized')||''")
  # Corrupt cache envelope: wrong identity under correct key must fail offline.
  page.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('sec02b1-authorized'));for(const v of Object.values(d))v.reader='foreign';localStorage.setItem('sec02b1-authorized',JSON.stringify(d))}""")
  ctx.set_offline(True);status(1,'music',503,'synthetic-b');ctx.set_offline(False)
  assert ctx.request.get(url+'/content/synthetic-b/1/music').status==401
  # Unexpected navigation must not fall back to the shell.
  stray=ctx.new_page();response=stray.goto(url+'/unknown');assert response.status==404;stray.close()
  control(configure={'ttl':100})
  status(1,'music',200,'synthetic-b');page.wait_for_timeout(180);ctx.set_offline(True);status(1,'music',503,'synthetic-b');ctx.set_offline(False)
  control(configure={'ttl':86400000,'version':2,'broken':True})
  page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  page.wait_for_timeout(1000);assert 'sec02b1-shell-1' in keys();assert 'sec02b1-shell-2' not in keys()
  ctx.set_offline(True);page.reload();assert page.locator('h1').is_visible();ctx.set_offline(False)
  control(configure={'broken':False})
  page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  page.wait_for_function("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
  page.close();page=ctx.new_page();page.goto(url)
  page.wait_for_function("async()=> (await caches.keys()).includes('sec02b1-shell-2') && !(await caches.keys()).includes('sec02b1-shell-1')")
  connect('b');status(1,'music',200,'synthetic-b')
  page.evaluate('lab.disconnect()');assert page.evaluate("localStorage.getItem('sec02b1-authorized')") is None
  ctx.close();b.close()
 print('PASS browser: real SW, offline, identity switch, stale response, reopen, expiry, failed install, old shell rollback, version activation, logout',flush=True)
finally:
 proc.terminate();proc.wait(timeout=5)
