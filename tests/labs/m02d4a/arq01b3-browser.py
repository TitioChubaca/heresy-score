"""ARQ B3: real Edge against loopback PostgreSQL and simulated music transport."""
import json,sys,time
from playwright.sync_api import sync_playwright
c=json.load(sys.stdin)
origin=c["origin"]
book="descent-of-angels"
with sync_playwright() as p:
 def launch():
  return p.chromium.launch_persistent_context(c["profile"],channel="msedge",headless=True,service_workers="allow",args=["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=127.0.0.1"])
 def control(ctx,d={}):
  r=ctx.request.post(origin+"/test-control",data=d,headers={"x-lab-control":c["control"]})
  assert r.ok
  return r.json()["music"]["effects"]
 def open_page(ctx):
  page=ctx.new_page();page.goto(origin+"/demo",wait_until="load");page.wait_for_function("()=>!!window.arq");return page
 def connect(page):
  assert page.evaluate("(token)=>arq.connect('synthetic-a',token)",c["token"])
 def cmd(page,op,details=None,n=1,verify=False):
  t=time.monotonic();r=page.evaluate("([op,n,d,v])=>arq.musical(op,n,d,v)",[op,n,details or {},verify])
  print("R2 CLIENT "+json.dumps({"suite":"B3","operation":op,"verify":verify,"ms":round((time.monotonic()-t)*1000),"ok":r.get("ok"),"code":r.get("code"),"unknown":r.get("outcomeUnknown",False)}),flush=True)
  return r
 def write(page,op,*args):
  return page.evaluate("([op,args])=>arq.write(op,...args)",[op,list(args)])
 ctx=launch()
 try:
  page=open_page(ctx);connect(page)
  assert write(page,"switchBook",book)["ok"]
  assert page.evaluate("()=>arq.snapshot().books.find(b=>b.id==='descent-of-angels').prefix")==0
  assert not page.evaluate("()=>arq.resource('descent-of-angels',1,'narrative')")["ok"]
  assert not cmd(page,"createPlaylist",{"name":"Synthetic blocked"},2)["ok"]
  before=control(ctx)
  assert cmd(page,"createPlaylist",{"name":"Synthetic unit 1"})["ok"]
  r=cmd(page,"createPlaylist",{"name":"Synthetic unit 1"});assert r["ok"] and r["code"]=="already-created"
  playlist=r["data"]["id"]
  assert control(ctx)==before+1
  assert cmd(page,"replaceItems",{"playlistId":playlist,"uris":["spotify:track:MockOne","spotify:track:MockTwo"]})["ok"]
  assert cmd(page,"renamePlaylist",{"playlistId":playlist,"name":"Synthetic renamed"})["ok"]
  assert write(page,"start",1)["ok"]
  assert cmd(page,"play",{"playlistId":playlist,"positionMs":0})["ok"]
  assert cmd(page,"pause")["ok"]
  assert write(page,"pause")["ok"]
  assert write(page,"resume")["ok"]
  assert cmd(page,"previous")["ok"]
  # One next effect with timeout after server receipt. Keep intent after full browser restart.
  before=control(ctx,{"delayMusic":3000})
  lost=cmd(page,"next");assert not lost["ok"] and lost["outcomeUnknown"],lost
  assert cmd(page,"next")["code"]=="verification-required"
  assert control(ctx)==before+1
  assert not page.evaluate("()=>arq.resource('descent-of-angels',1,'narrative')")["ok"]
  print("PASS seven mock commands; duplicate create and uncertain next blocked; no narrative unlock",flush=True)
 finally:
  ctx.close()
 ctx=launch()
 try:
  page=open_page(ctx);connect(page)
  assert page.evaluate("()=>arq.snapshot().activeId")==book
  assert cmd(page,"next")["code"]=="verification-required"
  assert cmd(page,"next",verify=True)["ok"]
  assert control(ctx)==before+1
  # Another uncertain result due to changed local context.
  before=control(ctx,{"delayMusic":3000})
  page.evaluate("()=>{window.musicJob=arq.musical('next',1,{});return true}")
  deadline=time.monotonic()+3
  while control(ctx)==before and time.monotonic()<deadline: page.wait_for_timeout(30)
  assert control(ctx)==before+1
  assert write(page,"finish")["ok"]
  stale=page.evaluate("()=>window.musicJob");assert not stale["ok"] and stale["outcomeUnknown"],stale
  assert cmd(page,"next")["code"]=="verification-required"
  assert cmd(page,"next",verify=True)["ok"]
  assert control(ctx)==before+1
  # Failed Spotify request must not prevent a new local reading; 503 uncertain/no receipt.
  assert page.evaluate("()=>arq.push(1,null)")["ok"]
  assert page.evaluate("()=>arq.resource('descent-of-angels',1,'narrative')")["ok"]
  before=control(ctx,{"failMusic":True})
  failed=cmd(page,"createPlaylist",{"name":"Synthetic unit 2"},2);assert not failed["ok"] and failed["outcomeUnknown"],failed
  assert cmd(page,"createPlaylist",{"name":"Synthetic unit 2"},2)["code"]=="verification-required"
  assert not cmd(page,"createPlaylist",{"name":"Synthetic unit 2"},2,True)["ok"]
  assert control(ctx)==before
  assert write(page,"start",2)["ok"]
  assert write(page,"pause")["ok"]
  assert write(page,"resume")["ok"]
  assert write(page,"finish")["ok"]
  assert page.evaluate("()=>arq.snapshot().books.find(b=>b.id==='descent-of-angels').completedUnits")==2
  assert not page.evaluate("()=>arq.resource('descent-of-angels',2,'narrative')")["ok"]
  assert write(page,"cloudPushChapter",2)["code"]=="legacy-writer-blocked"
  assert write(page,"log",2,"overwrite")["code"]=="existing-record"
  # Restore policy: localStorage failure on durable intent does not dispatch a mock effect.
  # Use a distinct scope (already authorized unit 1 playback) after resolving previous uncertainty.
  before=control(ctx)
  page.evaluate("""()=>{window.realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('arq-b3-music-'))throw new Error('quota');return window.realSet.call(this,k,v)}}""")
  blocked=cmd(page,"pause");assert blocked["code"]=="music-storage-failed",blocked
  page.evaluate("()=>{Storage.prototype.setItem=window.realSet}")
  assert control(ctx)==before
  # Restore a validated reading + v2 journal snapshot to an isolated, empty browser slot.
  # The slot is a single localStorage value, never a second active reader writer.
  proof=page.evaluate("""(snap)=>{
   const R=HSBookRegistry,B=HSBooks,P=HSPersistence,slot='arq-b3-restore-test';
   const validate=(j,owner)=>{const map=new Map([['journal',JSON.stringify(j)]]),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},state=P.load(store,'reading',{activeBookSlug:'flight-of-the-eisenstein'},B);return HSConsolidatedSync.create({storage:store,storageKey:'journal',state,registry:R,persistence:P,commit:()=>{throw Error('not active')},isLocalCurrent:()=>false,owner:()=>owner,protocol:2,newOperationId:()=>crypto.randomUUID(),transport:()=>{throw Error('network denied')}}).inspectJournal()};
   const backup=HSArqLabBackup.create({registry:R,projectRecord:HSSyncRecovery.record,validateJournal:validate});
   const adapter={read:()=>localStorage.getItem(slot),replace:x=>localStorage.setItem(slot,JSON.stringify(x))};
   let failed=false;const original=Storage.prototype.setItem;
   try{Storage.prototype.setItem=function(k,v){if(k===slot)throw Error('quota');return original.call(this,k,v)};backup.restoreSnapshot(snap,'synthetic-a',adapter)}catch{failed=true}finally{Storage.prototype.setItem=original}
   if(!failed||adapter.read()!==null)return false;
   backup.restoreSnapshot(snap,'synthetic-a',adapter);
   const raw=adapter.read();let blocked=false;try{backup.restoreSnapshot(snap,'synthetic-a',adapter)}catch{blocked=true}
   return blocked&&adapter.read()===raw&&Object.keys(JSON.parse(raw).reading.spotify.playlists).length===67;
  }""",c["backup"])
  assert proof
  print("PASS full restart/reconnect, context change, no replay, Spotify failure independent of reading, storage fail closed",flush=True)
 finally: ctx.close()
 ctx=launch()
 try:
  page=open_page(ctx);connect(page)
  snap=page.evaluate("()=>JSON.parse(localStorage.getItem('arq-b3-restore-test'))")
  assert snap["reading"]["books"]["fulgrim"]["pendingReopens"]["1"]["record"]["notes"]=="synthetic B3"
  assert len(snap["journal"]["pending"])==1 and len(snap["reading"]["spotify"]["playlists"])==67
  # Two tabs share one reading writer lock and persisted baseline.
  second=open_page(ctx);second.wait_for_function("()=>arq.snapshot().activeId==='descent-of-angels'")
  page.evaluate("()=>{window.writerJob=arq.write('log',3,'first tab');return true}")
  r2=write(second,"log",3,"second tab");r1=page.evaluate("()=>window.writerJob")
  assert r1["ok"] and not r2["ok"],(r1,r2)
  assert r2["code"]=="writer-unavailable",r2
  stored=page.evaluate("()=>JSON.parse(localStorage.getItem('arq-b2-reading-synthetic-a:'+localStorage.getItem('arq-c1-profile-synthetic-a')))")
  assert stored["done"]["3"]["notes"] in ["first tab","second tab"]
  print("PASS actual browser storage restore/quota/restart, 67 playlist associations, two-tab writer lock",flush=True)
  second.close()
  assert write(page,"switchBook","flight-of-the-eisenstein")["ok"]
  before_create=control(ctx,{"delayMusic":3000})
  result=cmd(page,"createPlaylist",{"name":"Synthetic R2 timed create"})
  assert not result["ok"] and result["outcomeUnknown"],result
  pending=page.evaluate("async()=>(await arq.exportProfile()).music.uncertain")
  assert any(entry[1]["operation"]=="createPlaylist" and entry[1]["payload"]["book"]=="flight-of-the-eisenstein" for entry in pending)
  assert cmd(page,"createPlaylist",{"name":"Synthetic R2 timed create"})["code"]=="verification-required"
  assert page.evaluate("async()=>(await arq.exportProfile()).music.uncertain")==pending
  assert control(ctx)==before_create+1
  assert cmd(page,"createPlaylist",{"name":"Synthetic R2 timed create"},verify=True)["ok"]
  assert control(ctx)==before_create+1
  assert cmd(page,"createPlaylist",{"name":"Synthetic R2 timed create"})["code"]=="already-created"
  assert control(ctx)==before_create+1
  print("R2 PASS deliberate createPlaylist timeout: durable intent, blocked duplicate, observed receipt, exactly one effect",flush=True)
 finally: ctx.close()
print("ARQ01B3 BROWSER PASS 3/3",flush=True)
