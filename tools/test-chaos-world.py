"""Native integrated seven-region acceptance; one initial natural save; all subsequent actions via UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()
seed=json.loads(raw);ru=locale.startswith('ru');legacy='contracts' not in seed['regions']['fire'];initial_rank=seed['hero']['stats']['lifesteal'];assert 1<=initial_rank<=10
assert seed['activeRegion']=='fire' and seed['regions']['fire']['completed'] and seed['regions']['fire']['kills']['demonLord']==1 and seed['hero']['unlockedSlots']==4 and 'emberMantle' in seed['hero']['gear'] and 'chaos' not in seed['regions']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000);pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible')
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
 home_pos={'fl':{'x':23,'y':18},'df':{'x':23,'y':18},'cm':{'x':23,'y':18},'marsh':{'x':23,'y':18},'frost':{'x':9,'y':31},'fire':{'x':25,'y':30},'chaos':{'x':27,'y':20}}
 def home(r):
  close(r);nav(r,'regions');act(r,'foresthome' if r=='fl' else 'home')
  drive_until(lambda:local(r)['hero']==home_pos[r],120)
 def travel(r,a,to,slots=4):
  home(r);nav(r,'regions');assert btn(r,a).is_enabled(),(r,a,local(r)['hero']);act(r,a);pg.locator('#'+to+'World').wait_for(state='visible')
  active={'fl':'green','df':'deadforest','cm':'crystal','marsh':'marsh','frost':'winter','fire':'fire','chaos':'chaos'}[to]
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
  if earned:
   assert q.count()==1 and q.get_attribute('data-earned')==str(earned).lower(),r
   assert '+3' in q.inner_text() and '+2' in q.inner_text(),(r,q.inner_text())
  else:assert q.count()==0,r
  assert btn(r,'buy:emberMantle').count()==0,r
  if r=='fl':assert bool(pg.locator('[data-slot="4"]').count())==(hero(r)['unlockedSlots']==5)
  else:assert bool(pg.locator('#'+r+'World [data-act^="equip:4:"]').count())==(hero(r)['unlockedSlots']==5)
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

 assert local('fire')['stage']==5 and hero('fire')['unlockedSlots']==4
 mantle('fire')
 if not local('fire').get('contracts',{}).get('active'):
  nav('fire','journal');act('fire','contracts');q=pg.locator('[data-act^="contractaccept:"]').first;assert q.is_enabled();q.click();close('fire')
 if not local('fire').get('landmarks',[]):
  nav('fire','regions');q=pg.locator('[data-act^="landmark:"]').first;assert q.is_enabled();q.click();drive_until(lambda:len(local('fire').get('landmarks',[]))>0)
 fire_book=local('fire')['contracts'];fire_marks=local('fire')['landmarks'];assert fire_book['active'] and fire_marks
 travel('fire','chaostravel','chaos');assert world()['v']==3 and local('chaos')['stage']==0 and hero('chaos')['stats']['lifesteal']==initial_rank
 assert world()['regions']['fire']['contracts']==fire_book and world()['regions']['fire']['landmarks']==fire_marks
 mantle('chaos')
 cd=hero('chaos')['dodgeCd'];pg.locator('#chaosMini').focus();pg.keyboard.press('Space');assert pg.locator('#chaosPanel').is_visible() and hero('chaos')['dodgeCd']==cd;assert pg.locator('#chaosPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');close('chaos')
 pg.locator('#chaosPause').click();before=snap('chaos');step(1500);assert snap('chaos')==before;pg.locator('#chaosPause').click()
 for _ in range(3):
  (pg.locator('#chaosWorld [data-dir="1,0"]').tap() if w<900 else pg.locator('#chaosWorld [data-dir="1,0"]').click());step(500)
 assert local('chaos')['hero']=={'x':30,'y':20};pg.locator('#chaosInteract').click();assert 'chaos:portal' in local('chaos')['claimed'] and local('chaos')['hero']==home_pos['chaos']
 nav('chaos','regions');assert pg.locator('[data-rebirth-eligible=false]').count()==1 and pg.locator('[data-act^=rebirth]').count()==0;close('chaos')
 merchant('chaos')
 # Only spend existing earned currency. All equipped weapon levels and gear persist.
 for name in ['staff','sword','hammer','axe','hook']:
  if name not in hero('chaos')['owned'] and btn('chaos','buy:'+name).count() and btn('chaos','buy:'+name).is_enabled():act('chaos','buy:'+name)
  for _ in range(6):
   q=btn('chaos','upgrade:'+name)
   if q.count() and q.is_enabled():act('chaos','upgrade:'+name)
 for gear in ['vest','boots','ring']:
  if btn('chaos','buy:'+gear).count() and btn('chaos','buy:'+gear).is_enabled():act('chaos','buy:'+gear)
 for _ in range(9):
  if btn('chaos','buy:potion').is_enabled():act('chaos','buy:potion')
 close('chaos')
 for stat in ['health','regen']:
  n=min(8,max(0,(hero('chaos')['souls']-10)//5))
  if n:spend('chaos',stat,n)
 stage=0;side=False;side_done=False;reloaded=False
 for i in range(850):
  z=local('chaos');hh=hero('chaos')
  if stage!=z['stage']:
   stage=z['stage'];print(w,'Chaos stage',stage,'HP',round(hh['hp']),'deaths',hh['deaths'],'goal',pg.locator('#chaosQuestText').inner_text(),flush=True)
  if z['completed']:break
  assert hh['unlockedSlots']==4 and hh['slots'][4] is None and 'emberMantle' in hh['gear']
  if stage==2 and not side:
   nav('chaos','journal');act('chaos','side:shrine');side=True
  if side and not side_done and 'chaos:secretChest' in z['claimed']:
   side_done=True;nav('chaos','journal');act('chaos','guide')
  if stage==3 and not reloaded:
   close('chaos');pg.locator('#chaosBack').click();pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
   assert local('chaos')['stage']==3 and 'chaos:secretChest' in local('chaos')['claimed'];reloaded=True
  if hh['hp']<120 and hh['pots'] and pg.locator('#chaosPotion').is_enabled():pg.locator('#chaosPotion').click()
  if i%3==0:pg.locator('#chaosGuide').click()
  step(1600)
 else:raise AssertionError(('campaign incomplete',local('chaos'),hero('chaos'),errs))
 z=local('chaos');assert z['stage']==5 and z['completed'] and z['kills']['chaosGod']==1 and side_done and reloaded
 assert hero('chaos')['gear'].count('emberMantle')==1 and hero('chaos')['unlockedSlots']==5 and hero('chaos')['slots'][4] is None
 # Real ore collection when the naturally earned hero has only one ore.
 if 'hook' not in hero('chaos')['owned']:
  if hero('chaos')['ore']<2:
   nav('chaos','map');m=pg.locator('#chaosMapCanvas');r=m.bounding_box();dims=m.evaluate('(e)=>({w:e.width,h:e.height,l:parseFloat(getComputedStyle(e).borderLeftWidth)||0,t:parseFloat(getComputedStyle(e).borderTopWidth)||0,r:parseFloat(getComputedStyle(e).borderRightWidth)||0,b:parseFloat(getComputedStyle(e).borderBottomWidth)||0})')
   z=min(dims['w']/58,dims['h']/42);dx=(dims['w']-58*z)/2;dy=(dims['h']-42*z)/2
   pg.mouse.click(r['x']+dims['l']+(dx+43.5*z)*(r['width']-dims['l']-dims['r'])/dims['w'],r['y']+dims['t']+(dy+21.5*z)*(r['height']-dims['t']-dims['b'])/dims['h'])
   for _ in range(120):
    pg.clock.run_for(1200)
    if local('chaos')['hero']=={'x':43,'y':21}:break
   assert local('chaos')['hero']=={'x':43,'y':21}
   before=hero('chaos')['ore'];pg.locator('#chaosInteract').click();assert hero('chaos')['ore']==before+1
  nav('chaos','gear');act('chaos','merchant')
  for _ in range(120):
   pg.clock.run_for(1200)
   if pg.locator('#chaosPanel').is_visible():break
  assert btn('chaos','buy:hook').is_enabled();act('chaos','buy:hook');close('chaos')
 nav('chaos','gear');assert btn('chaos','equip:4:hook').is_enabled();act('chaos','equip:4:hook');assert hero('chaos')['slots'][4]=='hook';close('chaos')

 nav('chaos','regions');assert pg.locator('[data-rebirth-eligible=true]').count()==1 and pg.locator('[data-act^=rebirth]').count()==0;close('chaos')
 mantle('chaos');pg.screenshot(path=f'/tmp/chaos212-{w}-complete.png')
 nav('chaos','base');act('chaos','basego');drive_until(lambda:pg.locator('#chaosPanel').is_visible(),70,1200)
 for k in ['towers','guards']:
  while btn('chaos','fort:'+k).is_enabled():act('chaos','fort:'+k)
 assert btn('chaos','patrol').is_enabled();act('chaos','patrol');assert local('chaos')['raidActive'];close('chaos')
 nav('chaos','regions');assert btn('chaos','travel').is_disabled();close('chaos');drive_until(lambda:not local('chaos')['raidActive'],140,1200)
 for source,a,target in [('chaos','travel','fire'),('fire','travel','frost'),('frost','travel','marsh'),('marsh','travel','cm'),('cm','travel','df'),('df','travel','fl'),('fl','foresttravel','df'),('df','crystaltravel','cm'),('cm','marshtravel','marsh'),('marsh','frosttravel','frost'),('frost','firetravel','fire'),('fire','chaostravel','chaos')]:
  travel(source,a,target,5);mantle(target)
  assert hero(target)['gear'].count('emberMantle')==1 and hero(target)['slots'][4]=='hook'
  if target=='fire':assert local('fire')['contracts']==fire_book and local('fire')['landmarks']==fire_marks
 assert local('chaos')['completed'] and local('chaos')['kills']['chaosGod']==1 and 'chaos:secretChest' in local('chaos')['claimed']
 close('chaos');pg.locator('#chaosBack').click();pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');mantle('chaos')
 assert hero('chaos')['gear'].count('emberMantle')==1 and hero('chaos')['unlockedSlots']==5 and hero('chaos')['slots'][4]=='hook'
 assert world()['regions']['fire']['contracts']==fire_book and world()['regions']['fire']['landmarks']==fire_marks
 assert all(world()['regions'][r]['completed'] for r in ['green','deadforest','crystal','marsh','winter','fire','chaos'])
 assert world()['v']==3 and not errs,errs
 print(w,locale,'PASS actual v2→v3 natural Fire→Chaos five stages/shrine/fifth hook/rebirth eligibility/raid→all seven regions→reload, Fire contract and landmarks preserved',flush=True);b.close()
