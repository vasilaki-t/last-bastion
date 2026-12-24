"""Native integrated five-region acceptance with an unchanged naturally completed Marsh save.
Run on exact candidate HTML: python -B test-frost-world.py 320 568 ru-RU legacy-marsh-core-seed.json path/index.html
Desktop: python -B test-frost-world.py 1280 800 en-US natural-marsh-core-seed.json path/index.html
No game state writes after initial seed. Every action is through actual UI.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()
seed=json.loads(raw);ru=locale.startswith('ru');legacy='contracts' not in seed['regions']['marsh'];initial_rank=seed['hero']['stats']['lifesteal'];assert 1<=initial_rank<=6
assert seed['activeRegion']=='marsh' and seed['regions']['marsh']['completed'] and seed['regions']['marsh']['kills']['necromancer']==1 and seed['hero']['unlockedSlots']==3 and seed['hero']['stats']['lifesteal']==initial_rank and 'winter' not in seed['regions']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000);pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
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
 def drive_until(pred,n=100,ms=1500):
  for i in range(n):
   if pred():return
   step(ms)
  assert pred(),'route timed out'
 home_pos={'fl':{'x':23,'y':18},'df':{'x':23,'y':18},'cm':{'x':23,'y':18},'marsh':{'x':23,'y':18},'frost':{'x':9,'y':31}}
 def home(r):
  close(r);nav(r,'regions');act(r,'foresthome' if r=='fl' else 'home')
  drive_until(lambda:local(r)['hero']==home_pos[r],120)
 def travel(r,a,to,slots=3):
  home(r);nav(r,'regions');assert btn(r,a).is_enabled(),(r,a,local(r)['hero']);act(r,a);pg.locator('#'+to+'World').wait_for(state='visible')
  active={'fl':'green','df':'deadforest','cm':'crystal','marsh':'marsh','frost':'winter'}[to]
  assert world()['activeRegion']==active
  assert hero(to)['unlockedSlots']==slots
 def merchant(r):
  close(r);nav(r,'gear');act(r,'merchant');drive_until(lambda:pg.locator('#'+r+'Panel').is_visible(),60,1000)
 def spend(r,name,n):
  close(r);nav(r,'stats');a=('soul:' if r=='fl' else 'stat:')+name
  for _ in range(n):
   prev=hero(r)['stats'][name];money=hero(r)['souls'];assert btn(r,a).is_enabled(),(r,name,prev,money);act(r,a)
   assert hero(r)['stats'][name]==prev+1 and hero(r)['souls']==money-5
  close(r)
 def permits(low,high):
  nav('frost','journal')
  for k,yes in [('lowerPermit',low),('highPermit',high)]:assert pg.locator('[data-frost-permit='+k+']').inner_text().startswith('✓' if yes else '🔒')
  close('frost')
 assert local('marsh')['stage']==5 and hero('marsh')['stats']['lifesteal']==initial_rank
 # Old raw book-less worlds must reopen as actual completed Marsh without resetting hero/progress.
 if legacy:assert not local('marsh').get('contracts',{}).get('claimed',[])
 travel('marsh','frosttravel','frost')
 assert local('frost')['stage']==0 and hero('frost')['stats']['lifesteal']==initial_rank and hero('frost')['slots'][3] is None
 assert world()['regions']['winter']['stage']==0 and world('lb_forgotten_world_v2_backup')['regions']['winter']['stage']==0
 assert world()['regions']['marsh']['completed'] and world()['regions']['marsh']['kills']['necromancer']==1
 assert world()['regions']['marsh']['contracts']['claimed']==[]
 # Native minimap and pause, no unintended dash or hidden overflows.
 cd=hero('frost')['dodgeCd'];pg.locator('#frostMini').focus();pg.keyboard.press('Space');assert pg.locator('#frostPanel').is_visible();assert hero('frost')['dodgeCd']==cd;assert pg.locator('#frostMini').get_attribute('aria-expanded')=='true';assert pg.locator('#frostPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close('frost')
 pg.locator('#frostPause').click();before=snap('frost');step(1800);assert snap('frost')==before;pg.locator('#frostPause').click()
 permits(False,False)
 # Spend only earned funds on actual gear, weapon, pet and potion purchases.
 merchant('frost')
 if btn('frost','buy:axe').count() and btn('frost','buy:axe').is_enabled():act('frost','buy:axe')
 assert 'axe' in hero('frost')['owned'];assert pg.locator('#frostWorld [data-act^="equip:3:"]').count()==0
 for name in ['staff','sword','hammer','axe']:
  for _ in range(4):
   q=btn('frost','upgrade:'+name)
   if q.is_enabled():act('frost','upgrade:'+name)
 assert all(hero('frost')['weaponLevels'][k]>=4 for k in ['staff','sword','hammer','axe'])
 for gear in ['vest','boots','ring']:
  if btn('frost','buy:'+gear).count() and btn('frost','buy:'+gear).is_enabled():act('frost','buy:'+gear)
 for _ in range(9):
  if btn('frost','buy:potion').is_enabled():act('frost','buy:potion')
 assert hero('frost')['pots']==9
 if btn('frost','pet:medicinePouch').is_enabled():act('frost','pet:medicinePouch')
 if btn('frost','petup:medicinePouch').is_enabled():act('frost','petup:medicinePouch')
 close('frost')
 for k,n in [('health',8),('regen',10)]:
  n=min(n,max(0,(hero('frost')['souls']-(10-initial_rank)*5)//5))
  if n:spend('frost',k,n)
 stage=0;side_started=False;side_done=False;reloaded=False
 for i in range(800):
  z=local('frost');h0=hero('frost')
  if z['stage']!=stage:
   stage=z['stage'];print(w,'Frost stage',stage,'hp',round(h0['hp']),'deaths',h0['deaths'],'goal',pg.locator('#frostQuestText').inner_text(),flush=True)
   permits(stage>=2,stage>=3);pg.screenshot(path=f'/tmp/frost205-{w}-stage{stage}.png')
  if z['completed']:break
  assert h0['unlockedSlots']==3 and h0['slots'][3] is None and h0['slots'][4] is None and h0['stats']['lifesteal']==initial_rank
  if stage==2 and not side_started:
   nav('frost','journal');assert btn('frost','side:cavern').is_visible() and btn('frost','side:cache').is_visible();act('frost','side:cavern');side_started=True
  if side_started and not side_done and 'frost:secretChest' in z['claimed']:
   side_done=True;nav('frost','journal');act('frost','guide');print(w,'optional cavern completed',flush=True)
  if stage==3 and not reloaded:
   close('frost');pg.locator('#frostBack').click();assert ('Ледяные горы' if ru else 'Frost Mountains') in pg.locator('#forgottenBtn').inner_text()
   pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
   assert local('frost')['stage']==3 and 'frost:secretChest' in local('frost')['claimed'];reloaded=True
  if h0['hp']<100 and h0['pots']>0 and pg.locator('#frostPotion').is_enabled():pg.locator('#frostPotion').click()
  if i%3==0 and pg.locator('#frostGuide').is_enabled():pg.locator('#frostGuide').click()
  step(1600)
 else:raise AssertionError(('Frost campaign incomplete',local('frost'),hero('frost'),errs))
 z=local('frost');assert z['stage']==5 and z['kills']['frostDragon']==1 and side_done and reloaded
 assert hero('frost')['unlockedSlots']==4 and hero('frost')['slots'][3] is None and hero('frost')['slots'][4] is None and hero('frost')['stats']['lifesteal']==initial_rank
 nav('frost','gear');assert btn('frost','equip:3:axe').is_enabled();assert pg.locator('#frostWorld [data-act^="equip:4:"]').count()==0
 act('frost','equip:3:axe');assert hero('frost')['slots'][3]=='axe' and hero('frost')['slots'][4] is None;close('frost')
 # Positive retained lifesteal remains purchaseable through canonical prior regions.
 travel('frost','travel','marsh',4);assert hero('marsh')['stats']['lifesteal']==initial_rank;spend('marsh','lifesteal',1)
 travel('marsh','travel','cm',4);assert hero('cm')['slots'][3]=='axe' and hero('cm')['stats']['lifesteal']==initial_rank+1;spend('cm','lifesteal',1)
 travel('cm','travel','df',4);assert hero('df')['slots'][3]=='axe' and hero('df')['stats']['lifesteal']==initial_rank+2;spend('df','lifesteal',1)
 travel('df','travel','fl',4);assert hero('fl')['slots'][3]=='axe' and hero('fl')['stats']['lifesteal']==initial_rank+3;spend('fl','lifesteal',1)
 travel('fl','foresttravel','df',4);assert hero('df')['stats']['lifesteal']==initial_rank+4
 travel('df','crystaltravel','cm',4);assert hero('cm')['stats']['lifesteal']==initial_rank+4
 travel('cm','marshtravel','marsh',4);assert hero('marsh')['stats']['lifesteal']==initial_rank+4
 travel('marsh','frosttravel','frost',4);assert local('frost')['completed'] and local('frost')['kills']['frostDragon']==1 and 'frost:secretChest' in local('frost')['claimed']
 spend('frost','lifesteal',10-(initial_rank+4));assert hero('frost')['stats']['lifesteal']==10
 nav('frost','stats');assert btn('frost','stat:lifesteal').is_disabled();close('frost')
 pg.locator('#frostBack').click();assert ('Ледяные горы' if ru else 'Frost Mountains') in pg.locator('#forgottenBtn').inner_text()
 pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
 assert hero('frost')['stats']['lifesteal']==10 and hero('frost')['slots'][3]=='axe' and hero('frost')['slots'][4] is None and local('frost')['completed']
 assert all(world()['regions'][r]['completed'] for r in ['green','deadforest','crystal','marsh','winter'])
 assert world()['hero']['unlockedSlots']==4;assert not errs,errs
 pg.screenshot(path=f'/tmp/frost205-{w}-complete.png');print(w,locale,'PASS natural Marsh legacy='+str(legacy)+'→Frost permits/cavern/Dragon/slot4/axe→all previous regions/lifesteal→cap/revisit/reload',flush=True);b.close()
