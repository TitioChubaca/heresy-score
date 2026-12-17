from pathlib import Path
import subprocess,json,tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory(prefix='sec02b3-keys-') as keys:
 proc=subprocess.Popen(['node',str(root/'run-lab.js'),keys],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
 cfg=json.loads(proc.stdout.readline());url='http://127.0.0.1:'+str(cfg['port'])
 def control(**v):
  proc.stdin.write(json.dumps(v)+'\n');proc.stdin.flush();assert proc.stdout.readline().strip()=='ACK'
 try:
  with tempfile.TemporaryDirectory(prefix='sec02b3-profile-') as profile,sync_playwright() as p:
   def launch(offline=False):return p.chromium.launch_persistent_context(profile,channel='msedge',headless=True,offline=offline,service_workers='allow')
   ctx=launch();a=ctx.pages[0];a.goto(url);a.wait_for_function('navigator.serviceWorker.controller!==null')
   def connect(page,who):assert page.evaluate('c=>lab.connect(c)',cfg[who])
   def get(page,n,k,book='synthetic-a'):return page.evaluate('x=>lab.get(...x)',[book,n,k])
   def status(page,n,k,want,book='synthetic-a'):
    v=get(page,n,k,book);assert v['status']==want,(n,k,want,v['status'])
   connect(a,'a');status(a,1,'narrative',200);status(a,2,'music',200)
   # Denial clears lease conservatively.
   status(a,2,'narrative',403);connect(a,'a');status(a,1,'narrative',200);status(a,2,'music',200)
   old=a.evaluate("localStorage.getItem('sec02b3-state')")
   control(rotate=True);status(a,1,'image',200)
   assert ctx.request.get(url+'/content/synthetic-a/1/narrative').status==401
   assert ctx.request.get(url+'/origin.js').status==404
   assert ctx.request.post(url+'/session',data={'code':'invalid'}).status==401
   a.evaluate("navigator.serviceWorker.controller.postMessage({type:'grant',unit:3})")
   assert get(a,4,'music')['status']==400
   saved=a.evaluate("localStorage.getItem('sec02b3-state')")
   ctx.set_offline(True)
   a.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('sec02b3-state'));s.lease.cert.signature='AAAA';localStorage.setItem('sec02b3-state',JSON.stringify(s))}""")
   status(a,1,'narrative',401)
   a.evaluate("(v)=>localStorage.setItem('sec02b3-state',v)",saved)
   a.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('sec02b3-state'));for(const v of Object.values(s.packages))v.body=v.body.slice(0,-10);localStorage.setItem('sec02b3-state',JSON.stringify(s))}""")
   status(a,1,'narrative',503)
   a.evaluate("(v)=>localStorage.setItem('sec02b3-state',v)",saved)
   ctx.set_offline(False)
   ctx.close();ctx=launch(True);a=ctx.pages[0];a.goto(url);status(a,1,'narrative',200);status(a,1,'image',200);status(a,3,'narrative',503)
   a.evaluate("()=>{window.realNow=Date.now;Date.now=()=>window.realNow()-60000}")
   status(a,1,'narrative',401);a.evaluate("()=>{Date.now=window.realNow}")
   control(revoke='a');status(a,1,'narrative',200)
   ctx.set_offline(False);status(a,1,'narrative',401)
   # Replay of old valid receipt rejected online.
   a.evaluate("(v)=>{localStorage.setItem('sec02b3-state',v);localStorage.removeItem('sec02b3-logout')}",old)
   a.reload();status(a,1,'narrative',401)
   connect(a,'a');status(a,1,'narrative',200)
   b=ctx.new_page();b.goto(url);status(b,1,'narrative',200)
   control(configure={'delay':700})
   a.evaluate("()=>{window.pending=lab.get('synthetic-a',1,'narrative')}");a.wait_for_timeout(150)
   control(grant={'done':[],'prepared':1},reader='a',book='synthetic-a')
   assert a.evaluate('pending')['status']==403
   control(configure={'delay':0});connect(b,'b');status(b,1,'music',200,'synthetic-b')
   ctx.set_offline(True);status(a,1,'music',200,'synthetic-b')
   b.evaluate("()=>{window.saved=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota')}}")
   assert b.evaluate('lab.disconnect()')==False
   b.evaluate("()=>{Storage.prototype.setItem=window.saved}")
   status(a,1,'music',401,'synthetic-b');ctx.set_offline(False)
   connect(a,'b');status(a,1,'music',200,'synthetic-b')
   a.evaluate("()=>{localStorage.setItem('sec02b3-state','{broken')}")
   status(a,1,'music',401,'synthetic-b');connect(a,'b');status(a,1,'music',200,'synthetic-b')
   print('PASS rotation, offline restart, clock regression, revocation reconciliation, replay online, multi-tab, quota logout, corrupt state',flush=True)
   control(configure={'lease':350})
   connect(a,'b');a.wait_for_timeout(500);ctx.set_offline(True);status(a,1,'music',401,'synthetic-b');ctx.set_offline(False)
   control(configure={'lease':86400000,'ttl':350})
   connect(a,'b');status(a,1,'music',200,'synthetic-b');a.wait_for_timeout(500);ctx.set_offline(True);status(a,1,'music',503,'synthetic-b');ctx.set_offline(False)
   control(configure={'ttl':86400000,'version':2})
   status(a,1,'music',401,'synthetic-b');connect(a,'b');status(a,1,'music',200,'synthetic-b')
   print('PASS certificate tampering, truncated package, expiry and incompatible editorial revision',flush=True)
   control(configure={'shell':2})
   a.evaluate("async()=>{await (await navigator.serviceWorker.getRegistration()).update()}")
   a.wait_for_function("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")
   ctx.close();ctx=launch();a=ctx.pages[0];a.goto(url);a.wait_for_function("async()=> (await caches.keys()).includes('sec02b3-shell-2')")
   a.wait_for_function("""async()=>{const w=navigator.serviceWorker.controller;if(!w)return false;return new Promise(resolve=>{const c=new MessageChannel();const timeout=setTimeout(()=>resolve(false),300);c.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data===2)};w.postMessage({type:'shell-version'},[c.port2])})}""")
   a.reload();assert a.evaluate('lab.shell')==2
   ctx.set_offline(True);status(a,1,'music',200,'synthetic-b')
   a.evaluate("navigator.serviceWorker.controller.postMessage({type:'rollback-shell'})")
   a.wait_for_function("async()=>!!(await (await caches.open('sec02b3-control')).match('/selected'))")
   a.reload();assert a.evaluate('lab.shell')==1;status(a,1,'music',200,'synthetic-b');status(a,1,'narrative',503,'synthetic-b')
   assert a.evaluate("async()=>{for(const k of ['sec02b3-shell-1','sec02b3-shell-2']){const c=await caches.open(k);for(const r of await c.keys()){if(/SYNTH_PROTECTED_|SYNTH_IMAGE_|fake-1/.test(await (await c.match(r)).text()))return false}}return true}")
   ctx.close()
   print('PASS actual offline shell rollback, authorized music retained, locked narrative absent',flush=True)
 finally:
  proc.terminate();proc.wait(timeout=5)
