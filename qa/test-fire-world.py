"""Native integrated six-region acceptance; one initial natural save; all subsequent actions via UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()
seed=json.loads(raw);ru=locale.startswith('ru');legacy='contracts' not in seed['regions']['winter'];initial_rank=seed['hero']['stats']['lifesteal'];assert 1<=initial_rank<=10
assert seed['activeRegion']=='winter' and seed['regions']['winter']['completed'] and seed['regions']['winter']['kills']['frostDragon']==1 and seed['hero']['unlockedSlots']==4 and 'emberMantle' not in seed['hero']['gear'] and 'fire' not in seed['regions']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000);pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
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
 home_pos={'fl':{'x':23,'y':18},'df':{'x':23,'y':18},'cm':{'x':23,'y':18},'marsh':{'x':23,'y':18},'frost':{'x':9,'y':31},'fire':{'x':25,'y':30}}
 def home(r):
  close(r);nav(r,'regions');act(r,'foresthome' if r=='fl' else 'home')
  drive_until(lambda:local(r)['hero']==home_pos[r],120)
 def travel(r,a,to,slots=4):
  home(r);nav(r,'regions');assert btn(r,a).is_enabled(),(r,a,local(r)['hero']);act(r,a);pg.locator('#'+to+'World').wait_for(state='visible')
  active={'fl':'green','df':'deadforest','cm':'crystal','marsh':'marsh','frost':'winter','fire':'fire'}[to]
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
 def mantle(r,earned=True):
  close(r);nav(r,'gear')
  q=pg.locator('#'+r+'World [data-legendary-gear=emberMantle]')
  if r=='fire' or earned:
   assert q.count()==1 and q.get_attribute('data-earned')==str(earned).lower(),r
   assert '+3' in q.inner_text() and '+2' in q.inner_text(),(r,q.inner_text())
  else:assert q.count()==0,r
  assert btn(r,'buy:emberMantle').count()==0 and pg.locator('#'+r+'World [data-act^="equip:4:"]').count()==0,r
  close(r)
  if earned:
   nav(r,'stats');hh=hero(r)
   for stat,gear,std,legend in [('armor','vest',4,3),('regen','ring',3,2)]:
    q=btn(r,('soul:' if r=='fl' else 'stat:')+stat)
    bonus=legend+(std if gear in hh['gear'] else 0)
    if r=='fl':
     assert f'+{bonus}' in q.locator('..').inner_text(),(r,stat,q.locator('..').inner_text())
    else:assert f'· {hh["stats"][stat]+bonus}' in q.inner_text(),(r,stat,q.inner_text())
   close(r)
 assert local('frost')['stage']==5 and hero('frost')['unlockedSlots']==4 and hero('frost')['slots'][4] is None
 mantle('frost',False)
 # Make the preservation test meaningful for a genuine legacy save, with real native actions.
 if not local('frost').get('contracts',{}).get('active'):
  nav('frost','journal');act('frost','contracts')
  q=pg.locator('[data-act^="contractaccept:"]').first;assert q.is_enabled();q.click();close('frost')
 if not local('frost').get('landmarks',[]):
  nav('frost','regions');q=pg.locator('[data-act^="landmark:"]').first;assert q.is_enabled();q.click()
  drive_until(lambda:len(local('frost').get('landmarks',[]))>0)
 frost_book=local('frost')['contracts'];frost_marks=local('frost')['landmarks'];assert frost_book['active'] and frost_marks
 travel('frost','firetravel','fire');assert local('fire')['stage']==0 and hero('fire')['stats']['lifesteal']==initial_rank and hero('fire')['slots'][4] is None
 assert world()['regions']['winter']['contracts']==frost_book and world()['regions']['winter']['landmarks']==frost_marks
 mantle('fire',False)
 cd=hero('fire')['dodgeCd'];pg.locator('#fireMini').focus();pg.keyboard.press('Space');assert pg.locator('#firePanel').is_visible() and hero('fire')['dodgeCd']==cd
 assert pg.locator('#firePanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close('fire')
 pg.locator('#firePause').click();before=snap('fire');step(1500);assert snap('fire')==before;pg.locator('#firePause').click()
 (pg.locator('#fireWorld [data-dir="1,0"]').tap() if w<900 else pg.locator('#fireWorld [data-dir="1,0"]').click());step(250)
 assert local('fire')['hero']=={'x':26,'y':30}
 pg.locator('#fireInteract').click();assert 'fire:portal' in local('fire')['claimed'] and local('fire')['hero']==home_pos['fire']
 merchant('fire')
 # Only spend existing earned currency. All equipped weapon levels and gear persist.
 for name in ['staff','sword','hammer','axe']:
  if name not in hero('fire')['owned'] and btn('fire','buy:'+name).count() and btn('fire','buy:'+name).is_enabled():act('fire','buy:'+name)
  for _ in range(6):
   q=btn('fire','upgrade:'+name)
   if q.count() and q.is_enabled():act('fire','upgrade:'+name)
 for gear in ['vest','boots','ring']:
  if btn('fire','buy:'+gear).count() and btn('fire','buy:'+gear).is_enabled():act('fire','buy:'+gear)
 for _ in range(9):
  if btn('fire','buy:potion').is_enabled():act('fire','buy:potion')
 close('fire')
 for stat in ['health','regen']:
  n=min(8,max(0,(hero('fire')['souls']-10)//5))
  if n:spend('fire',stat,n)
 stage=0;side=False;side_done=False;reloaded=False
 for i in range(850):
  z=local('fire');hh=hero('fire')
  if stage!=z['stage']:
   stage=z['stage'];print(w,'Fire stage',stage,'HP',round(hh['hp']),'deaths',hh['deaths'],'goal',pg.locator('#fireQuestText').inner_text(),flush=True)
  if z['completed']:break
  assert hh['unlockedSlots']==4 and hh['slots'][4] is None and 'emberMantle' not in hh['gear']
  if stage==2 and not side:
   nav('fire','journal');act('fire','side:vault');side=True
  if side and not side_done and 'fire:secretChest' in z['claimed']:
   side_done=True;nav('fire','journal');act('fire','guide')
  if stage==3 and not reloaded:
   close('fire');pg.locator('#fireBack').click();pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible')
   assert local('fire')['stage']==3 and 'fire:secretChest' in local('fire')['claimed'];reloaded=True
  if hh['hp']<120 and hh['pots'] and pg.locator('#firePotion').is_enabled():pg.locator('#firePotion').click()
  if i%3==0:pg.locator('#fireGuide').click()
  step(1600)
 else:raise AssertionError(('campaign incomplete',local('fire'),hero('fire'),errs))
 z=local('fire');assert z['stage']==5 and z['completed'] and z['kills']['demonLord']==1 and side_done and reloaded
 assert hero('fire')['gear'].count('emberMantle')==1 and hero('fire')['unlockedSlots']==4 and hero('fire')['slots'][4] is None
 mantle('fire');pg.screenshot(path=f'/tmp/fire209-{w}-complete.png')
 nav('fire','base');act('fire','basego');drive_until(lambda:pg.locator('#firePanel').is_visible(),70,1200)
 for k in ['towers','guards']:
  while btn('fire','fort:'+k).is_enabled():act('fire','fort:'+k)
 assert btn('fire','patrol').is_enabled();act('fire','patrol');assert local('fire')['raidActive'];close('fire')
 nav('fire','regions');assert btn('fire','travel').is_disabled();close('fire')
 drive_until(lambda:not local('fire')['raidActive'],140,1200)
 for source,a,target in [('fire','travel','frost'),('frost','travel','marsh'),('marsh','travel','cm'),('cm','travel','df'),('df','travel','fl'),('fl','foresttravel','df'),('df','crystaltravel','cm'),('cm','marshtravel','marsh'),('marsh','frosttravel','frost'),('frost','firetravel','fire')]:
  travel(source,a,target)
  mantle(target)
  assert hero(target)['gear'].count('emberMantle')==1 and hero(target)['slots'][4] is None
  if target=='frost':
   assert local('frost')['contracts']==frost_book and local('frost')['landmarks']==frost_marks
 assert local('fire')['completed'] and local('fire')['kills']['demonLord']==1 and 'fire:secretChest' in local('fire')['claimed']
 close('fire');pg.locator('#fireBack').click();pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible');mantle('fire')
 assert hero('fire')['gear'].count('emberMantle')==1 and hero('fire')['unlockedSlots']==4 and hero('fire')['slots'][4] is None
 assert world()['regions']['winter']['contracts']==frost_book and world()['regions']['winter']['landmarks']==frost_marks
 assert all(world()['regions'][r]['completed'] for r in ['green','deadforest','crystal','marsh','winter','fire'])
 assert not errs,errs
 print(w,locale,'PASS natural Frost legacy='+str(legacy)+'→Fire all five stages/portal/vault/Demon/Keeper/mantle/raid→all earlier regions earned-only gear→revisit/reload and Frost contract/landmarks preserved',flush=True);b.close()
