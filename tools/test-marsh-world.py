"""Native integrated journey, using an unmodified natural Crystal completion seed.
No game state writes after initial seed. All advancement, gear, stats and travel are real UI clicks.
Usage: python test-marsh-world.py 320 568 ru-RU natural-crystal-seed.json /path/to/built/index.html
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()
seed=json.loads(raw);ru=locale.startswith('ru')
assert seed['activeRegion']=='crystal' and seed['regions']['crystal']['completed'] and seed['hero']['unlockedSlots']==3 and seed['hero']['stats']['lifesteal']==0 and 'marsh' not in seed['regions']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000);pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible')
 def snap(r):return pg.evaluate('()=>__'+r+'()')
 def local(r):return snap(r) if r=='fl' else snap(r)['local']
 def hero(r):return snap(r) if r=='fl' else snap(r)['hero']
 def world(key='lb_forgotten_world_v2'):return pg.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",key)
 def nav(r,n):pg.locator('#'+r+'World [data-panel='+n+']').click()
 def btn(r,n):return pg.locator('#'+r+'World [data-act="'+n+'"]')
 def act(r,n):btn(r,n).click()
 def close(r):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def step(ms=1500):pg.clock.run_for(ms);assert not errs,errs
 def drive_until(pred,n=90,ms=1500):
  for i in range(n):
   if pred():return
   step(ms)
  assert pred(),'route timed out'
 def home(r):
  close(r);nav(r,'regions');act(r,'foresthome' if r=='fl' else 'home')
  drive_until(lambda:local(r)['hero']=={'x':23,'y':18})
 def travel(r,a,to):
  home(r);nav(r,'regions');assert btn(r,a).is_enabled(),(r,a,local(r)['hero']);act(r,a);pg.locator('#'+to+'World').wait_for(state='visible')
  active={'fl':'green','df':'deadforest','cm':'crystal','marsh':'marsh'}[to]
  assert world()['activeRegion']==active
  assert hero(to)['unlockedSlots']==3
 def merchant(r):
  close(r);nav(r,'gear');act(r,'merchant')
  drive_until(lambda:pg.locator('#'+r+'Panel').is_visible(),40,1000)
 def purchase_supplies():
  merchant('marsh')
  for name in ['staff','sword','hammer']:
   for _ in range(4):
    q=btn('marsh','upgrade:'+name)
    if q.is_enabled():act('marsh','upgrade:'+name)
  assert all(hero('marsh')['weaponLevels'][k]>=4 for k in ['staff','sword','hammer'])
  for gear in ['vest','boots','ring']:
   if btn('marsh','buy:'+gear).is_enabled():act('marsh','buy:'+gear)
  for _ in range(9):
   if btn('marsh','buy:potion').is_enabled():act('marsh','buy:potion')
  assert hero('marsh')['pots']==9
  if btn('marsh','pet:medicinePouch').is_enabled():act('marsh','pet:medicinePouch')
  if btn('marsh','petup:medicinePouch').is_enabled():act('marsh','petup:medicinePouch')
  close('marsh')
 def spend(r,name,n):
  close(r);nav(r,'stats');a=('soul:' if r=='fl' else 'stat:')+name
  for _ in range(n):
   prev=hero(r)['stats'][name];money=hero(r)['souls'];assert btn(r,a).is_enabled(),(r,name,prev,money);act(r,a)
   assert hero(r)['stats'][name]==prev+1 and hero(r)['souls']==money-5
  close(r)
 assert local('cm')['stage']==5
 travel('cm','marshtravel','marsh')
 assert local('marsh')['stage']==0 and hero('marsh')['stats']['lifesteal']==0
 assert world()['regions']['crystal']['completed'] and world('lb_forgotten_world_v2_backup')['regions']['marsh']['stage']==0
 # Map keyboard access must not fire dash; panel has no horizontal clipping.
 cd=hero('marsh')['dodgeCd'];pg.locator('#marshMini').focus();pg.keyboard.press('Space');assert pg.locator('#marshPanel').is_visible();assert hero('marsh')['dodgeCd']==cd;assert pg.locator('#marshMini').get_attribute('aria-expanded')=='true';assert pg.locator('#marshPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close('marsh')
 nav('marsh','stats');assert btn('marsh','stat:lifesteal').is_disabled();close('marsh')
 purchase_supplies()
 # Spend only genuinely earned souls on defensive prep; reserve 45 for later lifesteal cap.
 for k,n in [('health',5),('regen',5)]:
  n=min(n,max(0,(hero('marsh')['souls']-45)//5))
  if n:spend('marsh',k,n)
 stage=0;side_started=False;side_done=False;reloaded=False
 for i in range(600):
  z=local('marsh');h0=hero('marsh')
  if z['stage']!=stage:
   stage=z['stage'];print(w,'Marsh stage',stage,'hp',round(h0['hp']),'deaths',h0['deaths'],'goal',pg.locator('#marshQuestText').inner_text(),flush=True)
   pg.screenshot(path=f'/tmp/marsh200-{w}-stage{stage}.png')
  if z['completed']:break
  assert h0['unlockedSlots']==3 and h0['stats']['lifesteal']==0
  if stage==2 and not side_started:
   nav('marsh','journal');assert btn('marsh','side:crypt').is_visible();act('marsh','side:crypt');side_started=True
  if side_started and not side_done and 'marsh:secretChest' in z['claimed']:
   side_done=True;nav('marsh','journal');act('marsh','guide');print(w,'optional crypt completed',flush=True)
  if stage==3 and not reloaded:
   close('marsh');pg.locator('#marshBack').click();assert ('Проклятые болота' if ru else 'Cursed Marsh') in pg.locator('#forgottenBtn').inner_text()
   pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
   assert local('marsh')['stage']==3 and 'marsh:secretChest' in local('marsh')['claimed'];reloaded=True
  if h0['hp']<80 and h0['pots']>0 and pg.locator('#marshPotion').is_enabled():pg.locator('#marshPotion').click()
  if i%3==0 and pg.locator('#marshGuide').is_enabled():pg.locator('#marshGuide').click()
  step(1600)
 else:raise AssertionError(('Marsh campaign incomplete',local('marsh'),hero('marsh'),errs))
 z=local('marsh');assert z['stage']==5 and z['kills']['necromancer']==1 and side_done and reloaded
 assert hero('marsh')['stats']['lifesteal']==1 and hero('marsh')['unlockedSlots']==3
 nav('marsh','stats');t=btn('marsh','stat:lifesteal').inner_text();assert ('Вампиризм' if ru else 'Lifesteal') in t and '2%' in t and not ('закрыт' if ru else 'locked') in t.lower();close('marsh')
 # Canonical unlock must propagate to prior regions, not only show a positive label.
 travel('marsh','travel','cm');assert hero('cm')['stats']['lifesteal']==1;spend('cm','lifesteal',1)
 travel('cm','travel','df');assert hero('df')['stats']['lifesteal']==2;spend('df','lifesteal',1)
 travel('df','travel','fl');assert hero('fl')['stats']['lifesteal']==3;spend('fl','lifesteal',1)
 travel('fl','foresttravel','df');assert hero('df')['stats']['lifesteal']==4
 travel('df','crystaltravel','cm');assert hero('cm')['stats']['lifesteal']==4
 travel('cm','marshtravel','marsh');assert local('marsh')['stage']==5 and local('marsh')['kills']['necromancer']==1 and 'marsh:secretChest' in local('marsh')['claimed']
 spend('marsh','lifesteal',6);assert hero('marsh')['stats']['lifesteal']==10
 nav('marsh','stats');assert btn('marsh','stat:lifesteal').is_disabled();t=btn('marsh','stat:lifesteal').inner_text();assert '20%' in t and not ('закрыт' if ru else 'locked') in t.lower();assert hero('marsh')['souls']>=0;close('marsh')
 pg.locator('#marshBack').click();assert ('Проклятые болота' if ru else 'Cursed Marsh') in pg.locator('#forgottenBtn').inner_text()
 pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible');assert hero('marsh')['stats']['lifesteal']==10 and local('marsh')['completed']
 assert world()['regions']['green']['completed'] and world()['regions']['deadforest']['completed'] and world()['regions']['crystal']['completed']
 assert world()['regions']['marsh']['completed'] and world()['hero']['unlockedSlots']==3;assert not errs,errs
 pg.screenshot(path=f'/tmp/marsh200-{w}-complete.png');print(w,locale,'PASS native Crystal→Marsh stages/crypt/reload→lifesteal in all prior regions→cap/revisit/reload',flush=True);b.close()
