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
 def pos(sel):
  z=pg.locator('#'+u+sel).bounding_box();return {'x':z['x']+z['width']/2,'y':z['y']+z['height']/2}
 def touch(typ,pts):cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':pts})
 cdp=ctx.new_cdp_session(pg);pg.evaluate("window.__touchlog=[];['pointerdown','pointerup','pointercancel','click'].forEach(k=>document.addEventListener(k,e=>window.__touchlog.push([k,e.target.id,e.target.dataset.dir,e.pointerId,e.isPrimary,e.clientX,e.clientY]),true))")
 pad=pg.locator('#'+u+'Dpad').bounding_box();pt={'x':pad['x']+pad['width']*.83,'y':pad['y']+pad['height']*.82,'id':1}
 hit=pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).id',pt);assert hit==u+'Dpad',hit
 original=snap();before=original['local']['hero'];touch('touchStart',[pt]);pt2={**pt,'y':pt['y']+20};touch('touchMove',[pt2]);pg.clock.run_for(540);after=snap()['local']['hero']
 print(region,w,h,lang,'rim',before,after,'events',pg.evaluate('__touchlog'),flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{region}-{w}-{h}-held.png'))
 touch('touchEnd',[]);released=snap()['local']['hero'];pg.clock.run_for(1350);assert snap()['local']['hero']==released,('stuck',released,snap()['local']['hero'])
 if not patched: assert after['y']==before['y'];print('BASELINE downward ignored',flush=True)
 else:assert after['y']>before['y'],('wrong dir',before,after)
 # Secondary dash while held, chosen direction east unless blocked; use trusted actual input.
 pt={**pos('Stick'),'id':1};touch('touchStart',[pt]);pt={**pt,'x':pt['x']+30};touch('touchMove',[pt]);pg.clock.run_for(270)
 before=snap();dash={**pos('Dodge'),'id':2};touch('touchStart',[pt,dash]);touch('touchEnd',[dash]);pg.clock.run_for(135);after=snap()
 print(region,'combined',before['local']['hero'],after['local']['hero'],'cd',after['hero'].get('dodgeCd'),after['local'].get('dodgeCd'),'events',pg.evaluate('__touchlog'),flush=True)
 cd=after['hero'].get('dodgeCd',after['local'].get('dodgeCd',0))
 if patched:assert cd>0,(before,after)
 else:assert cd==0
 touch('touchEnd',[]);released=snap()['local']['hero'];pg.clock.run_for(1350);assert snap()['local']['hero']==released
 assert snap()['local']['stage']==original['local']['stage'] and snap()['local']['completed']==original['local']['completed']
 pg.locator('#'+u+'Back').tap();pg.locator('#forgottenBtn').wait_for(state='visible');pg.locator('#forgottenBtn').tap();pg.locator('#'+u+'World').wait_for(state='visible')
 assert snap()['local']['hero']==released and snap()['local']['stage']==original['local']['stage']
 assert not errs,errs;print('PASS' if patched else 'BASELINE actual secondary action missing','save/reopen preserved stage+position',flush=True);b.close()
