from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys, threading, functools, json, os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]); lang=sys.argv[3]; asset=Path(sys.argv[4]).resolve(); patched=sys.argv[5]=='fixed'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').tap();pg.locator('#flWorld').wait_for(state='visible')
 def snap():return pg.evaluate('__fl()')
 def click(sel):pg.locator(sel).tap()
 def pos(sel):
  z=pg.locator(sel).bounding_box();return {'x':z['x']+z['width']/2,'y':z['y']+z['height']/2}
 def touch(typ,pts):cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':pts})
 cdp=ctx.new_cdp_session(pg)
 pad=pg.locator('#flDpad').bounding_box();pt={'x':pad['x']+pad['width']*.83,'y':pad['y']+pad['height']*.82,'id':1}
 hit=pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).id',pt);assert hit=='flDpad',hit
 pg.evaluate("window.__touchlog=[];['pointerdown','pointerup','pointercancel','click'].forEach(k=>document.addEventListener(k,e=>window.__touchlog.push([k,e.target.id,e.target.dataset.dir,e.pointerId,e.isPrimary,e.clientX,e.clientY]),true))")
 before=snap()['hero'];touch('touchStart',[pt]);pt2={**pt,'y':pt['y']+20};touch('touchMove',[pt2]);pg.clock.run_for(1350);after=snap()['hero']
 print('blank rim',w,h,lang,'hit',hit,'before',before,'after',after,'tick',snap()['tick'],'event',pg.evaluate('__touchlog'),flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-{h}-held.png'))
 touch('touchEnd',[]);released=snap()['hero'];pg.clock.run_for(1350);assert snap()['hero']==released,('stuck',released,snap()['hero'])
 if not patched:assert after['y']==before['y'];print('BASELINE downward drag ignored/misdirected',flush=True)
 else:
  assert after['y']>before['y'],('wrong direction',before,after)
  # Real center stick drag and release, another touch on Dash while joystick held.
  pt={**pos('#flStick'),'id':1};touch('touchStart',[pt]);pt={**pt,'x':pt['x']+30};touch('touchMove',[pt]);pg.clock.run_for(540)
  before=snap();dash={**pos('#flDodge'),'id':2}
  touch('touchStart',[pt,dash]);touch('touchEnd',[dash]);pg.clock.run_for(135)
  after=snap();print('combined held stick/dash',before['hero'],after['hero'],'cooldown',after['dodgeCd'],'events',pg.evaluate('__touchlog'),flush=True);assert after['dodgeCd']>0
  touch('touchEnd',[]);released=snap()['hero'];pg.clock.run_for(1350);assert snap()['hero']==released
  # Native target Guide, then actual nearby attack.
  click('#flGuide')
  for _ in range(100):
   pg.clock.run_for(1350)
   if pg.locator('#flAttack').is_enabled():break
  assert pg.locator('#flAttack').is_enabled()
  click('#flAttack')
  for _ in range(100):
   pg.clock.run_for(1350)
   if snap()['kills']['wolf']>0:break
  assert snap()['kills']['wolf']>0
  print('PASS real dash and wolf attack after two touch movements, quest',snap()['quest'],snap()['kills']['wolf'],flush=True)
 assert not errs,errs;b.close()
