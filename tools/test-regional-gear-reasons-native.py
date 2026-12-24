from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys, threading, functools, json, os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]); lang=sys.argv[3]; asset=Path(sys.argv[4]).resolve(); patched=sys.argv[5]=='fixed'; region=sys.argv[6];seed=Path(sys.argv[7]).read_text();key='lb_forgotten_lands_v1' if region=='df' else 'lb_forgotten_world_v2';u=region
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2')&&!localStorage.getItem('lb_forgotten_lands_v1'))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').tap()
 if region=='df':
  pg.locator('#flWorld').wait_for(state='visible');pg.locator('#flWorld [data-panel=regions]').tap()
  if pg.locator('[data-act=foresttravel]').is_disabled():
   pg.locator('[data-act=foresthome]').tap()
   for _ in range(20):pg.clock.run_for(1350)
   pg.locator('#flWorld [data-panel=regions]').tap()
  pg.locator('[data-act=foresttravel]').tap()
 pg.locator('#'+u+'World').wait_for(state='visible')
 def snap():return pg.evaluate('__'+u+'()')
 def click(sel):pg.locator(sel).tap()
 prefix='#'+u
 # Approach merchant from a real out-of-range tile; Marsh natural save starts within2.
 if region=='marsh':
  pg.locator(prefix+'World [data-dir="1,0"]').tap();pg.clock.run_for(270)
 state=snap()
 assert abs(state['local']['hero']['x']-22)+abs(state['local']['hero']['y']-20)>2,state['local']['hero']
 click(prefix+'World [data-panel=gear]');assert snap()==state
 panel=pg.locator(prefix+'PanelBody');route=panel.locator('[data-act=merchant]')
 axe=panel.locator('[data-act="buy:axe"]');up=panel.locator('[data-act="upgrade:sword"]')
 assert axe.is_disabled() and up.is_disabled()
 print(region,'far',state['local']['hero'],'route bbox',route.bounding_box(),'panel',panel.bounding_box(),'axe',axe.inner_text(),'upgrade',up.inner_text(),flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{region}-{w}-far.png'))
 ru=lang.startswith('ru')
 if patched:
  assert ('3 кл.' if ru else '3 tiles') in route.inner_text() or ('4 кл.' if ru else '4 tiles') in route.inner_text()
  assert ('Подойдите к торговцу' if ru else 'Approach merchant') in axe.inner_text()
  assert ('Подойдите к торговцу' if ru else 'Approach merchant') in up.inner_text()
  assert panel.evaluate('(e)=>e.scrollWidth===e.clientWidth')
 click(prefix+'PanelBody [data-act=merchant]')
 for _ in range(50):
  pg.clock.run_for(1350)
  if pg.locator(prefix+'Panel').is_visible():break
 assert axe.is_enabled() and up.is_enabled()
 if patched:assert ('Рядом' if ru else 'Nearby') in route.inner_text()
 before=snap();click(prefix+'PanelBody [data-act="buy:axe"]');after=snap();assert 'axe' in after['hero']['owned'] and before['hero']['gold']-after['hero']['gold']==65
 before=after;click(prefix+'PanelBody [data-act="upgrade:sword"]');after=snap();assert after['hero']['weaponLevels']['sword']==before['hero']['weaponLevels']['sword']+1 and before['hero']['crystals']-after['hero']['crystals']==4*before['hero']['weaponLevels']['sword']
 # Hook unavailable due ore; distinguish from merchant distance.
 hook=panel.locator('[data-act="buy:hook"]');assert hook.is_disabled()
 print(region,'near',after['local']['hero'],'hook',hook.inner_text(),'actual axe cost 65, sword upgrade crystals',before['hero']['crystals']-after['hero']['crystals'],flush=True)
 if patched:assert ('Не хватает руды' if ru else 'Not enough ore') in hook.inner_text()
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{region}-{w}-near.png'))
 click(prefix+'PanelClose');click(prefix+'Back');pg.locator('#forgottenBtn').wait_for(state='visible');click('#forgottenBtn');pg.locator(prefix+'World').wait_for(state='visible');saved=snap()
 assert saved['hero']['owned']==after['hero']['owned'] and saved['hero']['weaponLevels']==after['hero']['weaponLevels'] and saved['local']['stage']==state['local']['stage']
 assert not errs,errs;print('PASS' if patched else 'BASELINE', 'actual shop buy/upgrade and save reopen',flush=True);b.close()
