"""Real HTTP old v4 save, actual merchant upgrade/portal activation/map waymarks."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import json,sys,os
ROOT=Path(__file__).resolve().parents[1]
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
raw=json.loads((ROOT/'packages/core/test/fixtures/natural-chaos-complete-v4-old.json').read_text())
raw['active']['activeRegion']='deadforest';assert len([m for m in raw['active']['regions']['deadforest']['landmarks'] if m.endswith('Bridge')])==3
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/debug-view.html';key='lb_forgotten_world_v2'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
 pg.goto(url);pg.evaluate('([k,v])=>{localStorage.setItem("lb_tut","1");localStorage.setItem("lb_settings",JSON.stringify({story:false,view:"2d"}));localStorage.setItem(k,v)}',[key,json.dumps(raw)]);pg.reload()
 pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__df()')
 def nav(panel):pg.locator('#dfWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#dfWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#dfPanel').is_visible():pg.locator('#dfPanelClose').click()
 def waitpos(x,y,near=0):
  for _ in range(250):
   a=st()['local']['hero']
   if abs(a['x']-x)+abs(a['y']-y)<=near:return
   pg.clock.run_for(135)
  raise AssertionError(('unreached',x,y,st()['local']['hero']))
 def mapgo(x,y):
  nav('map');m=pg.locator('#dfMapCanvas');m.scroll_into_view_if_needed()
  pos=m.evaluate('''(c,p)=>{let r=c.getBoundingClientRect(),s=getComputedStyle(c),L=parseFloat(s.borderLeftWidth),T=parseFloat(s.borderTopWidth),R=parseFloat(s.borderRightWidth),B=parseFloat(s.borderBottomWidth),sx=Math.min(c.width/48,c.height/34),dx=(c.width-48*sx)/2,dy=(c.height-34*sx)/2;return {x:r.left+L+((p[0]+.5)*sx+dx)*(r.width-L-R)/c.width,y:r.top+T+((p[1]+.5)*sx+dy)*(r.height-T-B)/c.height}}''',[x,y])
  pg.mouse.click(pos['x'],pos['y']);assert pg.locator('#dfPanel').is_hidden()
 def btn(id):return pg.locator('[data-act="waymark:'+id+'"]')
 # Existing gear and unlock prerequisites, not injected.
 nav('map');assert btn('center').get_attribute('data-waymark-status')=='bell';close()
 nav('gear');act('merchant');waitpos(22,20,1)
 if not pg.locator('#dfPanel').is_visible():nav('gear')
 before=st()['hero'];act('petup:trailBell');after=st()['hero'];assert 'trailBell' in after['pet']['upgrades'] and before['crystals']-after['crystals']==8
 close();nav('map');assert btn('center').get_attribute('data-waymark-status')=='portal';close()
 mapgo(27,18);waitpos(27,18);pg.locator('#dfInteract').click()
 assert 'deadforest:portal' in st()['local']['claimed'] and st()['local']['hero']=={'x':23,'y':18}
 endpoints=[]
 for id,x,y in [('west',8,8),('center',24,9),('east',38,11)]:
  nav('map');a=st();assert btn(id).get_attribute('data-waymark-status')=='ready',btn(id).get_attribute('data-waymark-status')
  if id=='west':pg.screenshot(path=str(ROOT/'dist'/f'waymark-{w}-ready.png'))
  act('waymark:'+id);assert pg.locator('#dfPanel').is_hidden();after=st()
  # No ordinary simulation elapsed under paused test clock. Actual activation only.
  assert after['local']=={**a['local'],'hero':{'x':x,'y':y}}
  assert after['hero']=={**a['hero'],'returnCd':45}
  assert pg.locator('#dfReturn').is_disabled()
  pg.clock.run_for(135);assert st()['local']['hero']=={'x':x,'y':y} # no stale auto-walk
  endpoints.append(st()['local']['hero'])
  if id=='east':break
  for _ in range(70):
   if st()['hero']['returnCd']==0:break
   pg.clock.run_for(135)
  assert pg.locator('#dfReturn').is_enabled();pg.locator('#dfReturn').click();assert st()['local']['hero']=={'x':23,'y':18}
  for _ in range(70):
   if st()['hero']['returnCd']==0:break
   pg.clock.run_for(135)
 # Exact checkpoint and cooldown survive HTTP reload, no route state resurrected.
 before=st();pg.locator('#dfBack').click();primary=pg.evaluate('(k)=>localStorage.getItem(k)',key);pg.reload();assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==primary
 pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 assert st()==before;nav('map');assert btn('east').get_attribute('data-waymark-status')=='cooldown'
 assert not errs,errs;print('PASS',w,h,locale,'real upgrade 8 crystals, portal, actual endpoints',endpoints,'exact no reward and shared cooldown, HTTP old v4 reload')
 b.close()
