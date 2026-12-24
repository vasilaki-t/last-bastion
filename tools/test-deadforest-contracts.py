"""Actual browser hunt and local contract roundtrip from naturally completed #183 save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__df()')
 def book():return st()['local']['contracts']
 assert st()['local']['stage']==5 and not book()['claimed']
 pg.locator('#dfWorld [data-panel=journal]').click();pg.locator('#dfWorld [data-act=contracts]').click()
 def cards():return pg.locator('[data-df-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.dfContractId)')
 first=cards();assert len(first)==4 and len(set(first))==4
 pg.screenshot(path=f'/tmp/df184-{w}-board.png')
 pg.locator('[data-df-contract-id]').first.locator('button').click();active=book()['active'];assert active['id']==first[0]
 species=next(iter(active['startKills']));base=active['startKills'][species]
 pg.locator('#dfPanelClose').click();pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');assert book()['active']==active
 pg.locator('#dfWorld [data-panel=journal]').click();pg.locator('#dfWorld [data-act=contracts]').click();pg.locator('[data-act=contractguide]').click()
 for i in range(90):
  if i%3==0:pg.locator('#dfGuide').click()
  pg.clock.run_for(1200)
  if st()['local']['kills'][species]>base:break
 assert st()['local']['kills'][species]>base
 # Cancel explicitly, same board but new baseline; no past kills counted.
 pg.locator('#dfWorld [data-panel=journal]').click();pg.locator('#dfWorld [data-act=contracts]').click();pg.once('dialog',lambda d:d.accept());pg.locator('[data-act=contractcancel]').click();assert cards()==first
 pg.locator('[data-df-contract-id]').first.locator('button').click();assert book()['active']['startKills'][species]>base
 pg.locator('[data-act=contractguide]').click()
 for i in range(180):
  if book()['claimed']:break
  if pg.locator('#dfPanel').is_visible():pg.locator('#dfPanelClose').click()
  if i%3==0:pg.locator('#dfGuide').click()
  if st()['hero']['hp']<45 and st()['hero']['pots']>0 and pg.locator('#dfPotion').is_enabled():pg.locator('#dfPotion').click()
  pg.clock.run_for(1200)
 assert book()['claimed']==[first[0]] and book()['active'] is None and st()['local']['stage']==5
 assert pg.locator('#dfPanel').is_visible() and len(cards())==4 and cards()!=first
 pg.screenshot(path=f'/tmp/df184-{w}-claimed.png')
 pg.locator('#dfPanelClose').click();pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');assert book()['claimed']==[first[0]] and st()['hero']['pet']
 assert not errs,errs
 print(w,locale,'PASS legacy DF migration, 4 offers, real hunt, cancel/reset, actual NPC claim, new board, reload',flush=True)
 b.close()
