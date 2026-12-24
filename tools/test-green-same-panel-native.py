from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys, threading, functools, json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w=int(sys.argv[1]); lang=sys.argv[2]; asset=Path(sys.argv[3]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']); pg=b.new_context(viewport={'width':w,'height':int(sys.argv[4]) if len(sys.argv)>4 else (700 if w<500 else 844)},locale=lang,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def snap():return pg.evaluate('__fl()')
 def click(sel):pg.locator(sel).tap()
 def output(name):print(name,snap()['quest'],snap()['kills']['wolf'],snap()['hero'],pg.locator('#flQuest').inner_text(),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-{name}.png'))

 click('#flWorld [data-panel=gear]');click('[data-act=merchant]')
 for i in range(100):
  pg.clock.run_for(1350)
  if pg.locator('#flPanel').is_visible():break
 p=pg.locator('#flPanelBody');btn=pg.locator('[data-act="buy:potion"]')
 assert btn.is_enabled(),snap()
 btn.scroll_into_view_if_needed();old=p.evaluate('e=>e.scrollTop');before=snap()
 btn.tap();after=snap();new=p.evaluate('e=>e.scrollTop')
 assert after['pots']==before['pots']+1 and after['gold']==before['gold']-18 and old>100 and abs(new-old)<=3,(old,new,before,after)
 print('actual same Gear panel potion purchase preserves scroll',old,new,before['gold'],after['gold'],flush=True)
 click('#flWorld [data-panel=base]');assert p.evaluate('e=>e.scrollTop')==0
 print('different panel resets to top',flush=True);b.close()
