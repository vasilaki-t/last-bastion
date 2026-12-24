"""Old v4 save, real native Chaos hunt, shared hero phase persisted on reopen."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'
seed=json.loads(raw);active=seed['active'];assert seed['v']==4 and active['activeRegion']=='chaos' and active['regions']['chaos']['completed'] and 'weaponCrit' not in active['hero']
key='lb_forgotten_world_v2'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")")
 pg.clock.install();pg.goto(html);pg.locator('#forgottenBtn').click();pg.clock.run_for(1600);pg.locator('#chaosWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__chaos()')
 def saved():return json.loads(pg.evaluate('(k)=>localStorage.getItem(k)',key))
 def nav(panel):pg.locator('#chaosWorld [data-panel='+panel+']').click()
 def act(a):pg.locator('#chaosWorld [data-act="'+a+'"]').click()
 def close():
  if pg.locator('#chaosPanel').is_visible():pg.locator('#chaosPanelClose').click()
 nav('journal');act('contracts');first=pg.locator('#chaosWorld [data-act^=contractaccept]').first.get_attribute('data-act');act(first)
 contract=st()['local']['contracts']['active'];species=next(iter(contract['startKills']));start=contract['startKills'][species]
 act('contractguide')
 for i in range(180):
  if st()['local']['kills'][species]>start and st()['hero'].get('weaponCrit'):break
  close()
  if i%3==0:pg.locator('#chaosGuide').click()
  if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#chaosPotion').is_enabled():pg.locator('#chaosPotion').click()
  pg.clock.run_for(1200)
 assert st()['local']['kills'][species]>start
 # Return to the safe hub before saving so reopening cannot legitimately advance counters via nearby mobs.
 close();nav('regions');act('home')
 for i in range(90):
  pg.clock.run_for(1500)
  if st()['local']['hero']=={'x':27,'y':20}:break
 assert st()['local']['hero']=={'x':27,'y':20}
 counters=st()['hero']['weaponCrit'];assert len(counters)==5 and all(isinstance(n,int) and 0<=n<=4 for n in counters.values())
 close();pg.locator('#chaosBack').click();world=saved()
 assert world['v']==4 and world['cycle']==seed['cycle'] and world['history']==seed['history'] and world['active']['hero']['weaponCrit']==counters
 assert all('weaponCrit' not in zone for zone in world['active']['regions'].values())
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 assert saved()['active']['hero']['weaponCrit']==counters
 pg.locator('#forgottenBtn').click();pg.clock.run_for(300);pg.locator('#chaosWorld').wait_for(state='visible');assert saved()['active']['hero']['weaponCrit']==counters
 assert not errs,errs
 print(w,locale,'PASS real hunt from old v4, five shared phases persisted, no region duplication, cycle/history intact',counters,flush=True);b.close()
