"""Actual Chromium native exclusive lock, v4 real save, 2 tabs and immediate same-tab reload."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];raw=Path(sys.argv[4]).read_text();asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'
seed=json.loads(raw);assert seed['v']==3 and seed['activeRegion']=='chaos' and seed['regions']['chaos']['completed'];key='lb_forgotten_world_v2';ru=lang=='ru'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if ru else 'en-US',has_touch=w<500,is_mobile=w<500,reduced_motion='reduce',accept_downloads=True)
 ctx.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")")
 errs=[]
 def newpage():
  q=ctx.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.set_default_timeout(10000);q.goto(html);return q
 def world(q):return q.evaluate("(k)=>JSON.parse(localStorage.getItem(k))",key)
 def locks(q):return q.evaluate("async()=>{const x=await navigator.locks.query();return x.held.filter(l=>l.name==='lb-forgotten-world-exclusive').map(l=>l.mode)}")
 def resume(q):
  q.locator('#forgottenBtn').click()
  try:q.locator('#flWorld').wait_for(state='visible',timeout=5000)
  except Exception:
   print('resume failure title',q.locator('#forgottenBtn').get_attribute('title'),'busy',q.locator('#forgottenBtn').get_attribute('aria-busy'),'locks',locks(q),'active',q.evaluate('()=>__fl()!==null'),'revision',world(q)['revision'],'errors',errs,flush=True)
   q.screenshot(path=f'/tmp/writer214-{w}-resume-failed.png');raise
 a=newpage();assert a.evaluate("()=>!!navigator.locks?.request")
 a.locator('#forgottenBtn').click();a.locator('#chaosWorld').wait_for(state='visible')
 # Earned v3 canonical seed, actual explicit rebirth user actions to create real v4.
 a.locator('#chaosWorld [data-panel=regions]').click()
 def act(x):a.locator('#chaosWorld [data-act="rebirth:'+x+'"]').click()
 act('open');act('boon-resolve')
 if a.locator('[data-act="rebirth:save"]').count():act('save');act('boon-resolve')
 with a.expect_download() as d:act('export')
 assert json.loads(d.value.path().read_text())['v']==3
 act('ack');act('confirm');a.locator('#flWorld').wait_for(state='visible')
 assert world(a)['v']==4 and world(a)['cycle']=='1';archive=world(a)['history']
 a.locator('#flPause').click()
 # Two actual tabs, same browser storage & native lock scope. No test-side lock or fake save.
 c=newpage();assert world(c)['v']==4 and locks(c)==['exclusive'],(world(c)['v'],locks(c),locks(a),errs)
 before=world(c)['revision'];c.locator('#forgottenBtn').click()
 c.wait_for_function("()=>document.querySelector('#forgottenBtn').getAttribute('aria-busy')==='true'")
 c.wait_for_function("()=>document.querySelector('#forgottenBtn').title.includes("+json.dumps('занято' if ru else 'busy')+")")
 assert not c.locator('#flWorld').is_visible() and c.evaluate('()=>__fl()') is None and locks(c)==['exclusive']
 assert world(c)['revision']>=before and world(c)['history']==archive
 c.screenshot(path=f'/tmp/writer214-{w}-busy.png')
 # Permanent contention displays manual retry. Once A exits, B reads latest committed bytes.
 a.locator('#flBack').click();a.locator('#flWorld').wait_for(state='hidden');resumed_revision=world(c)['revision'];resume(c)
 assert locks(c)==['exclusive'] and not a.locator('#flWorld').is_visible() and world(c)['revision']>=resumed_revision
 c.locator('#flPause').click()
 # Transient contention: A requests while B holds; B exits during retry window; A auto-acquires without second click.
 a.locator('#forgottenBtn').click()
 a.wait_for_function("()=>document.querySelector('#forgottenBtn').title.includes("+json.dumps('Ожидаем' if ru else 'Waiting')+")")
 c.locator('#flBack').click();c.locator('#flWorld').wait_for(state='hidden')
 a.locator('#flWorld').wait_for(state='visible',timeout=5000)
 assert locks(a)==['exclusive'] and not c.locator('#flWorld').is_visible()
 assert world(a)['v']==4 and world(a)['cycle']=='1' and world(a)['history']==archive
 # Multiple immediate same-tab reloads (no explicit lock waits, no second click).
 for i in range(5):
  a.locator('#flBack').click();a.locator('#flWorld').wait_for(state='hidden');r=world(a)['revision'];a.reload();resume(a)
  v=world(a);assert v['v']==4 and v['cycle']=='1' and v['history']==archive and v['revision']>=r and locks(a)==['exclusive'];print(w,'reload',i+1,'revision',v['revision'],flush=True)
 a.locator('#flWorld [data-panel=stats]').click();assert a.locator('[data-rebirth-summary="1"]').is_visible();a.screenshot(path=f'/tmp/writer214-{w}-resumed.png')
 assert not errs,errs
 print(w,lang,'PASS actual v4, second tab blocked, retry after permanent busy, transient auto-acquire with one click, five immediate reloads, one native writer, history preserved',flush=True);b.close()
