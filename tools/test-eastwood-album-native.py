"""Portable Eastwood album native check, recreated after executor reset. No generated logs.
Usage: python tools/test-eastwood-album-native.py WIDTH HEIGHT LOCALE BRANCH ENDING
Build dist/debug-view.html first. Optional CHROMIUM_EXECUTABLE and QA_SCREENSHOTS.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import json,os,sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
ROOT=Path(__file__).resolve().parents[1]
width,height=map(int,sys.argv[1:3]);locale=sys.argv[3];branch=sys.argv[4];ending=sys.argv[5]
raw=(ROOT/'packages/core/test/fixtures/natural-green-complete-v1.json').read_text()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/'dist')));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/debug-view.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':width,'height':height},locale=locale,is_mobile=width<500,has_touch=width<900,reduced_motion='reduce').new_page()
 albumkey='lb_fl_adventure_ledger_v1';legacy='{"v":1,"stealth":{"west":56,"center":52}}'
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(15000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));window.__seededWorld=false;if(!localStorage.getItem('lb_forgotten_lands_v1')){localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+");window.__seededWorld=true;}")
 pg.add_init_script("if(!localStorage.getItem("+json.dumps(albumkey)+"))localStorage.setItem("+json.dumps(albumkey)+","+json.dumps(legacy)+")")
 def albumRaw():return pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(url)
 pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def openjournal():pg.locator('#flWorld [data-panel=journal]').click()
 def host():return pg.evaluate('()=>JSON.stringify(__fl())')
 def sav():return pg.evaluate("()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes('forgotten'))))")
 openjournal();pg.locator('[data-act=caravanscout]').click()
 for _ in range(40):
  h=json.loads(host())['hero']
  if abs(h['x']-24)+abs(h['y']-20)<=1:break
  pg.clock.run_for(135)
 else:raise AssertionError('Scout not reached')
 openjournal();pg.locator('[data-act=caravanstart]').click();wrap=pg.locator('.eastCaravan');wrap.wait_for()
 start_host=host();start_save=sav();assert albumRaw()==legacy
 act=lambda k:wrap.locator('[data-ec-action='+k+']')
 phase=lambda:wrap.get_attribute('data-phase')
 print('entered',branch,ending,'host',json.loads(start_host)['hero'],flush=True)
 def drive(choice,end):
  last=''
  for i in range(1100):
   ph=phase()
   if ph!=last:print(wrap.get_attribute('data-tick'),ph,wrap.locator('[data-ec-cart]').inner_text(),flush=True);last=ph
   if ph in ['won','lost','abandoned']:return ph
   if ph=='choice' and act(choice).is_enabled():act(choice).click()
   elif ph=='finalChoice' and act(end).is_enabled():act(end).click()
   elif act('interact').is_visible() and act('interact').is_enabled():act('interact').click()
   elif int(wrap.get_attribute('data-actors'))>0:
    if act('intercept').get_attribute('aria-pressed')!='true':act('intercept').click()
    if act('ability').is_enabled():act('ability').click()
   elif act('follow').get_attribute('aria-pressed')!='true':act('follow').click()
   pg.clock.run_for(405)
   if i==60 and os.environ.get('QA_SCREENSHOTS'):pg.screenshot(path=str(Path(os.environ['QA_SCREENSHOTS'])/f'caravan-{width}-{choice}.png'))
  raise AssertionError('timeout '+phase())
 result=drive(branch,ending);assert result=='won',result
 earned={'v':2,'stealth':{'west':56,'center':52},'caravan':{branch+':'+ending:True}}
 assert json.loads(albumRaw())==earned;medal_raw=albumRaw();assert wrap.locator('[data-ec-album-status]').inner_text()
 if os.environ.get('QA_SCREENSHOTS'):pg.screenshot(path=str(Path(os.environ['QA_SCREENSHOTS'])/f'album-{width}-victory.png'))
 assert host()==start_host and sav()==start_save
 print('win isolated',wrap.get_attribute('data-tick'),flush=True)
 act('retry').click();assert phase()=='spring';pg.clock.run_for(600);act('exit').click();assert host()==start_host and sav()==start_save and albumRaw()==medal_raw
 assert pg.locator('[data-adventure-album="3"]').count()==1
 print('retry and abandon exact host/save/medal',flush=True)
 pg.locator('[data-act=caravanstart]').click();pg.clock.run_for(1200);assert host()==start_host and sav()==start_save
 pg.reload();assert not pg.evaluate('()=>window.__seededWorld'), 'unexpected fixture reseed on same-origin HTTP reload'
 assert sav()==start_save and albumRaw()==medal_raw, 'checkpoint changed before game launch'
 pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible');assert not wrap.is_visible()
 actual_host=host();actual_save=sav();print('reload host eq',actual_host==start_host,'storage eq',actual_save==start_save,flush=True)
 assert actual_host==start_host and actual_save==start_save and albumRaw()==medal_raw
 openjournal();assert pg.locator('[data-adventure-album="3"]').count()==1
 assert not errors,errors
 print('PASS private reload, host/storage and V1→V2 medal',width,height,locale,branch,ending,flush=True)
 b.close()
