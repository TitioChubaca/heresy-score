from pathlib import Path
import subprocess,json,tempfile,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
proc=subprocess.Popen(['node',str(root/'run-lab.js')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
cfg=json.loads(proc.stdout.readline());url='http://127.0.0.1:'+str(cfg['port'])
def control(**v):
 proc.stdin.write(json.dumps(v)+'\n');proc.stdin.flush();assert proc.stdout.readline().strip()=='ACK'
try:
 with tempfile.TemporaryDirectory(prefix='sec02b2-profile-') as profile, sync_playwright() as p:
  def launch(offline=False):
   return p.chromium.launch_persistent_context(profile,channel='msedge',headless=True,offline=offline,service_workers='allow')
  ctx=launch();a=ctx.pages[0];a.set_default_timeout(12000);a.goto(url)
  a.wait_for_function('navigator.serviceWorker.controller!==null')
  def connect(page,who):assert page.evaluate('c=>lab.connect(c)',cfg[who])
  def get(page,n,k,book='synthetic-a'):return page.evaluate('x=>lab.get(...x)',[book,n,k])
  def status(page,n,k,want,book='synthetic-a'):assert get(page,n,k,book)['status']==want
  connect(a,'a');status(a,1,'narrative',200);status(a,1,'image',200)
  m=get(a,2,'music');assert m['value']['tracks'][1]['offsetMs']==60000
  status(a,2,'narrative',403);status(a,3,'narrative',403)
  assert cfg['a'] not in a.evaluate("localStorage.getItem('sec02b2-state')")
  assert ctx.request.get(url+'/content/synthetic-a/1/narrative').status==401
  assert ctx.request.get(url+'/origin.js').status==404
  assert ctx.request.get(url+'/content/synthetic-a/3/narrative?done=3').status==404
  assert ctx.request.post(url+'/session',data={'code':'invalid'}).status==401
  assert a.evaluate("""async()=>{const c=await caches.open('sec02b2-shell-1');const ks=await c.keys();return ks.length===4&&(await Promise.all(ks.map(async k=>(await c.match(k)).text()))).every(t=>!t.includes('SYNTH_PROTECTED_')&&!t.includes('SYNTH_IMAGE_')&&!t.includes('fake-1'))}""")
  a.evaluate("navigator.serviceWorker.controller.postMessage({type:'grant',unit:3})")
  status(a,3,'narrative',403)
  ctx.close()
  ctx=launch(True);a=ctx.pages[0];a.goto(url);assert get(a,2,'music')['source']=='offline';status(a,1,'narrative',200);status(a,3,'narrative',503)
  print('PASS complete browser close/reopen offline',flush=True)
  # Tampered signed payload must fail; restore exact fixture afterward.
  original=a.evaluate("localStorage.getItem('sec02b2-state')")
  a.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('sec02b2-state'));for(const v of Object.values(s.packages))v.body=v.body.slice(0,-2)+'AA';localStorage.setItem('sec02b2-state',JSON.stringify(s))}""")
  status(a,1,'narrative',503)
  a.evaluate("(v)=>localStorage.setItem('sec02b2-state',v)",original)
  a.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('sec02b2-state'));s.lease.signature='AAAA';localStorage.setItem('sec02b2-state',JSON.stringify(s))}""")
  status(a,1,'narrative',401)
  a.evaluate("(v)=>localStorage.setItem('sec02b2-state',v)",original)
  b=ctx.new_page();b.goto(url);status(b,1,'narrative',200);b.evaluate('lab.disconnect()');status(a,1,'narrative',401)
  ctx.set_offline(False);connect(a,'a')
  control(configure={'delay':700})
  a.evaluate("()=>{window.pending=lab.get('synthetic-a',1,'narrative')}")
  a.wait_for_timeout(150)
  control(grant={'done':[1,3],'reopened':[1],'paused':2},reader='a',book='synthetic-a')
  assert a.evaluate('pending')['status']==403
  control(grant={'done':[1],'paused':2,'images':[1]},reader='a',book='synthetic-a')
  a.evaluate("()=>{window.pending=lab.get('synthetic-a',1,'narrative')}")
  a.wait_for_timeout(150);connect(b,'b');assert a.evaluate('pending')['status']==409
  control(configure={'delay':0})
  status(b,1,'music',200,'synthetic-b');status(b,1,'narrative',403,'synthetic-b')
  status(a,1,'narrative',503)
  print('PASS multi-tab logout, identity switch, concurrent grant revocation, stale response, signed corruption',flush=True)
  b.evaluate("""()=>{window.savedSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('test','QuotaExceededError')}}""")
  status(b,1,'music',507,'synthetic-b')
  b.evaluate('()=>{Storage.prototype.setItem=window.savedSet}')
  control(configure={'lease':300})
  connect(b,'b');b.wait_for_timeout(450);ctx.set_offline(True);status(b,1,'music',401,'synthetic-b');ctx.set_offline(False)
  control(configure={'lease':86400000,'ttl':300})
  connect(b,'b');status(b,1,'music',200,'synthetic-b');b.wait_for_timeout(450);ctx.set_offline(True);status(b,1,'music',503,'synthetic-b');ctx.set_offline(False)
  control(configure={'ttl':86400000})
  connect(b,'b')
  control(configure={'shell':2,'broken':True})
  b.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  b.wait_for_timeout(700);assert b.evaluate("async()=> (await caches.keys()).includes('sec02b2-shell-1') && !(await caches.keys()).includes('sec02b2-shell-2')")
  control(configure={'broken':False})
  b.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  b.wait_for_function("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
  ctx.close();ctx=launch();a=ctx.pages[0];a.goto(url)
  a.wait_for_function("async()=> (await caches.keys()).includes('sec02b2-shell-2') && !(await caches.keys()).includes('sec02b2-shell-1')")
  control(configure={'shell':1,'version':2})
  a.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}")
  a.wait_for_function("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
  ctx.close();ctx=launch();a=ctx.pages[0];a.goto(url)
  a.wait_for_function("async()=> (await caches.keys()).includes('sec02b2-shell-1') && !(await caches.keys()).includes('sec02b2-shell-2')")
  connect(a,'b');status(a,1,'music',200,'synthetic-b');status(a,1,'narrative',403,'synthetic-b')
  assert a.evaluate("async()=>{const c=await caches.open('sec02b2-shell-1');return (await c.keys()).length===4}")
  ctx.close()
  print('PASS quota failure, failed install, full activation and shell rollback with separate editorial revision',flush=True)
finally:
 proc.terminate();proc.wait(timeout=5)
