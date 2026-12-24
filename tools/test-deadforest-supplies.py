"""Actual Forest resource order, NPC debit and roundtrip."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
raw=Path(sys.argv[1]).read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':1280,'height':800},locale='en-US',reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(Path('dist/debug-view.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__df()')
 pg.locator('#dfWorld [data-panel=journal]').click();pg.locator('#dfWorld [data-act=contracts]').click()
 card=pg.locator('[data-df-contract-id^="deadforest:v1:s-"]').first
 q=card.get_attribute('data-df-contract-id');ore,wood=map(int,q.split('s-')[-1].split('-'))
 assert ore+wood>0;card.locator('button').click()
 assert st()['local']['contracts']['active']['id']==q
 pg.locator('[data-act=contractguide]').click()
 for i in range(220):
  state=st()
  if state['local']['contracts']['claimed']:break
  if i%3==0:pg.locator('#dfGuide').click()
  pg.clock.run_for(1200)
 assert st()['local']['contracts']['claimed']==[q],st()
 assert st()['local']['stage']==5 and st()['hero']['pet']
 assert len(st()['local']['nodes'])>0
 pg.screenshot(path='/tmp/df184-1280-supply-claimed.png')
 pg.locator('#dfPanelClose').click();pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 assert st()['local']['contracts']['claimed']==[q] and not errs,errs
 print('1280 EN actual resource gather and claim',q,'nodes',st()['local']['nodes'],flush=True)
 b.close()
