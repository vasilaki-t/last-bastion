"""Both real regional shop panels carry truthful weapon/equipment previews (local fixture only)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json,re
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text()
html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
en=locale.startswith('en')
assert json.loads(raw)['completed']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 def page(raw=None):
  pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));"+("localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+");" if raw else ""))
  pg.clock.install();pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
  return pg,errs
 def check(pg,root):
  pg.locator(root+' [data-panel=gear]').click()
  assert pg.locator(root+' [data-weapon-guide]').count()==5
  assert pg.locator(root+' [data-gear-guide]').count()==3
  assert ('Damage per hit:' if en else 'Урон за удар:') in pg.locator(root+' [data-weapon-guide=sword]').inner_text()
  assert '65%' in pg.locator(root+' [data-weapon-guide=axe]').inner_text()
  assert 'ms' in pg.locator(root+' [data-gear-guide=boots]').inner_text()
  assert ('Damage from a 12-power hit:' if en else 'Урон от удара силой 12:') in pg.locator(root+' [data-gear-guide=vest]').inner_text()
 pg,errs=page();check(pg,'#flWorld')
 assert '405 ms → 405 ms' in pg.locator('#flWorld [data-gear-guide=boots]').inner_text()
 assert ('No speed gain yet' if en else 'Пока без ускорения') in pg.locator('#flWorld [data-gear-guide=boots]').inner_text()
 assert not errs,errs;b.close()
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg,errs=page(raw);check(pg,'#flWorld')
 pg.locator('#flPanelClose').click()
 pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresthome]').click()
 for _ in range(90):
  pg.clock.run_for(1500)
  if pg.evaluate('()=>__fl().hero')=={'x':23,'y':18}:break
 assert pg.evaluate('()=>__fl().hero')=={'x':23,'y':18}
 pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresttravel]').click();pg.locator('#dfWorld').wait_for(state='visible')
 check(pg,'#dfWorld')
 hero=pg.evaluate('()=>__df().hero')
 assert hero['unlockedSlots']==2 and hero['pet'] is None
 assert pg.locator('#dfWorld [data-act^="equip:2:"]').count()==0
 assert not errs,errs
 print(w,locale,'PASS real Green and DF shops, real preview, no early slot unlock',flush=True)
 b.close()
