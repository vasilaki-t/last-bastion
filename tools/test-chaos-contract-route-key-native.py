from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();raw=json.loads(Path(sys.argv[2]).read_text());active=raw['active'];active['activeRegion']='chaos';local=active['regions']['chaos'];local['hero']={'x':27,'y':20};local['contracts']['active']={'id':'chaos:v1:h-voidBoar-3','startKills':{'voidBoar':local['kills']['voidBoar']}};key='lb_forgotten_world_v2'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__chaos()')
 
 def signature():
  x=st();s=x['local'];return [s['hero'],s['claimed'],s['contracts']['active'],s['kills']['voidBoar'],x['hero']['slots'],[(m['id'],m['p'],m['hp']>0) for m in s['mobs'] if m['kind']=='voidBoar' and not m.get('raid')]]
 tick=st()['local']['tick'];prev=signature();stable=changes=0
 for i in range(40):
  pg.clock.run_for(135);now=signature()
  if now==prev:stable+=1
  else:changes+=1
  prev=now
 assert stable>=35 and st()['local']['tick']-tick>=35;print('IDLE ROUTE STABLE',st()['local']['tick']-tick,stable,changes,flush=True)
 pg.locator('#chaosGuide').click();start=st()['local']['hero'];initial=st()['local']['kills']['voidBoar']
 for i in range(250):
  if st()['local']['kills']['voidBoar']>initial:break
  if i%30==0:pg.locator('#chaosGuide').click()
  pg.clock.run_for(135)
 assert st()['local']['kills']['voidBoar']>initial,(start,st()['local']['hero']);pg.locator('#chaosBack').click();pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}");pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');assert st()['local']['contracts']['active']==local['contracts']['active'] and st()['local']['kills']['voidBoar']>initial;print('REAL GUIDE KILL AND RELOAD PASS',st()['local']['hero'],flush=True);b.close()
