"""Standalone actual Fire combat/controller native acceptance. Fixture seeds only a representative prior hero, not quest progress."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install();pg.goto(Path(sys.argv[4] if len(sys.argv)>4 else 'fire-fixture.html').resolve().as_uri()+('?en' if lang=='en' else ''))
 def s():return pg.evaluate('fixture.view.snapshot()')
 def nav(n):pg.locator('#fireWorld [data-panel='+n+']').click()
 def btn(n):return pg.locator('#fireWorld [data-act="'+n+'"]')
 def act(n):btn(n).click()
 def close():pg.locator('#firePanelClose').click()
 def guide():pg.locator('#fireGuide').click()
 def mantle(earned):
  nav('gear');assert pg.locator('[data-legendary-gear=emberMantle]').get_attribute('data-earned')==str(earned).lower();assert '+3' in pg.locator('[data-legendary-gear=emberMantle]').inner_text() and '+2' in pg.locator('[data-legendary-gear=emberMantle]').inner_text();assert btn('buy:emberMantle').count()==0;assert pg.locator('#fireWorld [data-act^="equip:4:"]').count()==0;close()
 pg.clock.run_for(300);assert s()['hero']['unlockedSlots']==4 and 'emberMantle' not in s()['hero']['gear']
 pg.locator('#fireMini').focus();cd=s()['hero']['dodgeCd'];pg.keyboard.press('Space');assert pg.locator('#firePanel').is_visible() and s()['hero']['dodgeCd']==cd;assert pg.locator('#firePanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close()
 for n in ['journal','gear','stats','base','regions']:
  nav(n);assert pg.locator('#firePanel').is_visible();assert pg.locator('#fireWorld [data-panel='+n+']').get_attribute('aria-pressed')=='true'
  if n=='base':assert btn('patrol').is_disabled()
  close()
 mantle(False);pg.locator('#firePause').click();before=s();pg.clock.run_for(1500);assert s()==before;assert pg.locator('#firePause').get_attribute('aria-pressed')=='true';pg.locator('#firePause').click()
 pg.locator('#fireWorld [data-dir="1,0"]').tap();pg.clock.run_for(250)
 assert s()['local']['hero']=={'x':26,'y':30};assert ('Камень' if lang=='ru' else 'Stone') in pg.locator('#fireInteract').inner_text()
 pg.locator('#fireInteract').click();assert 'fire:portal' in s()['local']['claimed'] and s()['local']['hero']=={'x':25,'y':30}
 pg.screenshot(path=f'/tmp/fire208-{w}-arrival.png')
 stage=0;side=False;side_done=False
 for i in range(850):
  st=s();local=st['local'];hero=st['hero']
  if local['stage']!=stage:stage=local['stage'];print(w,'stage',stage,'hp',round(hero['hp']),'goal',pg.locator('#fireQuestText').inner_text(),flush=True)
  if local['completed']:break
  assert hero['unlockedSlots']==4 and hero['slots'][4] is None and 'emberMantle' not in hero['gear']
  if stage==2 and not side:
   nav('journal');act('side:vault');side=True
  if side and not side_done and 'fire:secretChest' in local['claimed']:
   side_done=True;nav('journal');act('guide');print(w,'vault complete',flush=True)
  if hero['hp']<120 and hero['pots'] and pg.locator('#firePotion').is_enabled():pg.locator('#firePotion').click()
  if i%3==0:guide()
  pg.clock.run_for(1600)
 else:raise RuntimeError(('campaign incomplete',s(),errs))
 z=s();assert z['local']['completed'] and z['local']['kills']['demonLord']==1 and z['hero']['unlockedSlots']==4 and z['hero']['slots'][4] is None and z['hero']['gear'].count('emberMantle')==1 and side_done;mantle(True)
 pg.screenshot(path=f'/tmp/fire208-{w}-complete.png')
 nav('base');act('basego')
 for i in range(70):
  pg.clock.run_for(1200)
  if pg.locator('#firePanel').is_visible():break
 assert pg.locator('#firePanel').is_visible()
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
  if s()['local']['hero']=={'x':25,'y':30}:break
 nav('regions');assert btn('travel').is_enabled();assert ('Ледяные горы' if lang=='ru' else 'Frost Mountains') in btn('travel').inner_text();act('travel');assert pg.evaluate('fixture.counts().leaves')==1
 assert not errs,errs;print(w,'PASS real portal + guide + vault + Demon + Mantle + four slots/no5th + patrol + Frost return',flush=True);b.close()
