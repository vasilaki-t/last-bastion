"""Standalone actual Chaos combat/controller native acceptance. Fixture uses actual naturally completed Fire hero, not Chaos progression."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install();pg.goto(Path(sys.argv[4] if len(sys.argv)>4 else 'chaos-fixture.html').resolve().as_uri()+('?en' if lang=='en' else ''))
 def s():return pg.evaluate('fixture.view.snapshot()')
 def nav(n):pg.locator('#chaosWorld [data-panel='+n+']').click()
 def btn(n):return pg.locator('#chaosWorld [data-act="'+n+'"]')
 def act(n):btn(n).click()
 def close():pg.locator('#chaosPanelClose').click()
 def guide():pg.locator('#chaosGuide').click()
 def mantle(earned):
  nav('gear');assert pg.locator('[data-legendary-gear=emberMantle]').get_attribute('data-earned')==str(earned).lower();assert '+3' in pg.locator('[data-legendary-gear=emberMantle]').inner_text() and '+2' in pg.locator('[data-legendary-gear=emberMantle]').inner_text();assert btn('buy:emberMantle').count()==0;assert bool(pg.locator('#chaosWorld [data-act^="equip:4:"]').count())==(s()['hero']['unlockedSlots']==5);close()
 pg.clock.run_for(300);assert s()['hero']['unlockedSlots']==4 and 'emberMantle' in s()['hero']['gear']
 pg.locator('#chaosMini').focus();cd=s()['hero']['dodgeCd'];pg.keyboard.press('Space');assert pg.locator('#chaosPanel').is_visible() and s()['hero']['dodgeCd']==cd;assert pg.locator('#chaosPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close()
 for n in ['journal','gear','stats','base','regions']:
  nav(n);assert pg.locator('#chaosPanel').is_visible();assert pg.locator('#chaosWorld [data-panel='+n+']').get_attribute('aria-pressed')=='true'
  if n=='base':assert btn('patrol').is_disabled()
  close()
 mantle(True);pg.locator('#chaosPause').click();before=s();pg.clock.run_for(1500);assert s()==before;assert pg.locator('#chaosPause').get_attribute('aria-pressed')=='true';pg.locator('#chaosPause').click()
 for _ in range(3):
  pg.locator('#chaosWorld [data-dir="1,0"]').tap();pg.clock.run_for(500)
 assert s()['local']['hero']=={'x':30,'y':20};assert ('Камень' if lang=='ru' else 'Stone') in pg.locator('#chaosInteract').inner_text()
 pg.locator('#chaosInteract').click();assert 'chaos:portal' in s()['local']['claimed'] and s()['local']['hero']=={'x':27,'y':20}
 pg.screenshot(path=f'/tmp/chaos211-{w}-arrival.png')
 nav('regions');assert pg.locator('[data-rebirth-eligible=false]').count()==1;close()
 nav('gear');act('merchant')
 for _ in range(70):
  pg.clock.run_for(1200)
  if pg.locator('#chaosPanel').is_visible():break
 assert pg.locator('#chaosPanel').is_visible()
 for name in ['staff','sword','hammer','axe','hook']:
  if btn('buy:'+name).count() and btn('buy:'+name).is_enabled():act('buy:'+name)
  for _ in range(5):
   if btn('upgrade:'+name).count() and btn('upgrade:'+name).is_enabled():act('upgrade:'+name)
 for k in ['vest','boots','ring']:
  if btn('buy:'+k).is_enabled():act('buy:'+k)
 for _ in range(9):
  if btn('buy:potion').is_enabled():act('buy:potion')
 close()
 nav('stats')
 for stat in ['health','regen']:
  for _ in range(10):
   if btn('stat:'+stat).is_enabled():act('stat:'+stat)
 close()
 stage=0;side=False;side_done=False
 for i in range(850):
  st=s();local=st['local'];hero=st['hero']
  if local['stage']!=stage:stage=local['stage'];print(w,'stage',stage,'hp',round(hero['hp']),'goal',pg.locator('#chaosQuestText').inner_text(),flush=True)
  if local['completed']:break
  assert hero['unlockedSlots']==4 and hero['slots'][4] is None and 'emberMantle' in hero['gear']
  if stage==2 and not side:
   nav('journal');act('side:shrine');side=True
  if side and not side_done and 'chaos:secretChest' in local['claimed']:
   side_done=True;nav('journal');act('guide');print(w,'shrine complete',flush=True)
  if hero['hp']<120 and hero['pots'] and pg.locator('#chaosPotion').is_enabled():pg.locator('#chaosPotion').click()
  if i%3==0:guide()
  pg.clock.run_for(1600)
 else:raise RuntimeError(('campaign incomplete',s(),errs))
 z=s();assert z['local']['completed'] and z['local']['kills']['chaosGod']==1 and z['hero']['unlockedSlots']==5 and z['hero']['slots'][4] is None and z['hero']['gear'].count('emberMantle')==1 and side_done;mantle(True)
 # Real ore collection when the naturally earned hero has only one ore.
 if 'hook' not in s()['hero']['owned']:
  if s()['hero']['ore']<2:
   nav('map');m=pg.locator('#chaosMapCanvas');r=m.bounding_box();dims=m.evaluate('(e)=>({w:e.width,h:e.height,l:parseFloat(getComputedStyle(e).borderLeftWidth)||0,t:parseFloat(getComputedStyle(e).borderTopWidth)||0,r:parseFloat(getComputedStyle(e).borderRightWidth)||0,b:parseFloat(getComputedStyle(e).borderBottomWidth)||0})')
   z=min(dims['w']/58,dims['h']/42);dx=(dims['w']-58*z)/2;dy=(dims['h']-42*z)/2
   pg.mouse.click(r['x']+dims['l']+(dx+43.5*z)*(r['width']-dims['l']-dims['r'])/dims['w'],r['y']+dims['t']+(dy+21.5*z)*(r['height']-dims['t']-dims['b'])/dims['h'])
   for _ in range(120):
    pg.clock.run_for(1200)
    if s()['local']['hero']=={'x':43,'y':21}:break
   assert s()['local']['hero']=={'x':43,'y':21}
   before=s()['hero']['ore'];pg.locator('#chaosInteract').click();assert s()['hero']['ore']==before+1
  nav('gear');act('merchant')
  for _ in range(120):
   pg.clock.run_for(1200)
   if pg.locator('#chaosPanel').is_visible():break
  assert btn('buy:hook').is_enabled();act('buy:hook');close()
 nav('gear');assert btn('equip:4:hook').is_enabled();act('equip:4:hook');assert s()['hero']['slots'][4]=='hook';close()
 nav('regions');assert pg.locator('[data-rebirth-eligible=true]').count()==1 and pg.locator('[data-act^=rebirth]').count()==0;close()
 pg.screenshot(path=f'/tmp/chaos211-{w}-complete.png')
 nav('base');act('basego')
 for i in range(70):
  pg.clock.run_for(1200)
  if pg.locator('#chaosPanel').is_visible():break
 assert pg.locator('#chaosPanel').is_visible()
 for k in ['towers','guards']:
  while btn('fort:'+k).is_enabled():act('fort:'+k)
 assert btn('patrol').is_enabled();act('patrol');assert s()['local']['raidActive'];close()
 nav('regions');assert btn('travel').is_disabled();close()
 for i in range(140):
  pg.clock.run_for(1200)
  if not s()['local']['raidActive']:break
 assert not s()['local']['raidActive']
 nav('regions');act('home')
 for i in range(70):
  pg.clock.run_for(1200)
  if s()['local']['hero']=={'x':27,'y':20}:break
 nav('regions');assert btn('travel').is_enabled();assert ('Огненные земли' if lang=='ru' else 'Fire Lands') in btn('travel').inner_text();act('travel');assert pg.evaluate('fixture.counts().leaves')==1
 assert not errs,errs;print(w,'PASS real portal + guide + shrine + Chaos God + retained Mantle + earned fifth hook + honest rebirth status + patrol + Fire return',flush=True);b.close()
