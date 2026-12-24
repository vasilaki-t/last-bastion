"""Browser QA for the isolated Green Lands mode using actual controls and persisted state."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce' if 'reduced' in sys.argv[4:] else 'no-preference').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 assert pg.locator('#flCanvas').bounding_box()['height']>100
 pg.screenshot(path='/tmp/fl-'+str(w)+'-initial.png')
 pg.locator('[data-panel="regions"]').click();assert pg.locator('#flPanelBody article').count()>=7;assert pg.locator('#flPanelBody article').nth(1).inner_text().startswith('🔒');pg.locator('#flPanelClose').click()
 pg.locator('[data-panel="stats"]').click();assert pg.locator('#flPanelBody .flGrid article').count()==10;pg.locator('#flPanelClose').click()
 pg.locator('[data-panel="gear"]').click();assert pg.locator('#flPanelBody [data-slot]').count()==1;pg.locator('#flPanelClose').click()
 pg.locator('[data-dir="-1,0"]').click();pg.wait_for_function("()=>__fl().hero.x===22")
 # Tap actual guide then advance virtual time; no engine fixture/edit.
 pg.clock.install()
 for i in range(1,4):
  pg.locator('#flGuide').click()
  for j in range(12):
   pg.clock.run_for(2300)
   if pg.evaluate("()=>__fl().kills.wolf")>=i:break
  assert pg.evaluate("()=>__fl().kills.wolf")>=i
 pg.locator('#flGuide').click()
 for j in range(15):
  pg.clock.run_for(2200)
  if pg.evaluate("()=>__fl().quest")>=1:break
 assert pg.evaluate("()=>__fl().quest")==1
 pg.screenshot(path='/tmp/fl-'+str(w)+'-quest.png')
 before=pg.evaluate("()=>__fl()");pg.locator('#flBack').click();assert pg.locator('#flWorld').is_hidden()
 pg.locator('#forgottenBtn').click();after=pg.evaluate("()=>__fl()");assert before['quest']==after['quest'] and before['stats']==after['stats'] and before['kills']==after['kills']
 pg.locator('[data-panel="map"]').click();assert pg.locator('#flPanelBody canvas').is_visible();pg.screenshot(path='/tmp/fl-'+str(w)+'-map.png');pg.locator('#flPanelClose').click()
 def watch_drive(stage,n=120):
  main=pg.evaluate("()=>__fl().quest")
  pg.locator('[data-panel="journal"]').click();card=pg.locator('[data-watch-stage="'+str(stage-1)+'"]')
  assert card.locator('[data-act="watchguide"]').is_visible();card.locator('[data-act="watchguide"]').click()
  for _ in range(n):
   st=pg.evaluate("()=>__fl()")
   if st['watchQuest']>=stage:break
   if pg.locator('#flPanel').is_visible():pg.locator('#flPanelClose').click()
   if pg.locator('#flGuide').is_enabled():pg.locator('#flGuide').click()
   pg.clock.run_for(2200)
   st=pg.evaluate("()=>__fl()")
   if st['hp']<32 and st['pots'] and pg.locator('#flPanel').is_hidden() and pg.locator('#flPotion').is_enabled():pg.locator('#flPotion').click()
  st=pg.evaluate("()=>__fl()")
  assert st['watchQuest']==stage and st['quest']==main,st
  if stage==1:assert st['kills']['rare']>=1 and 'crate1' in st['breaks']
  if stage==2:assert st['kills']['hidden']>=1 and 'ruinCamp' in st['claimed']
  if stage==3:assert st['patrolRaids']>=1 and st['completed']
  pg.locator('[data-panel="journal"]').click();assert pg.locator('[data-watch-stage="'+str(stage-1)+'"]').get_attribute('data-claimed')=='true';assert pg.locator('[data-watch-stage="'+str(stage-1)+'"] [data-act="watchguide"]').count()==0
  pg.screenshot(path='/tmp/fl167-'+str(w)+'-watch'+str(stage)+'.png')
  pg.locator('#flPanelClose').click();pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert pg.evaluate("()=>__fl().watchQuest")==stage
  print(w,'watch stage',stage,'actual objective/reward/claimed and reload',flush=True)
 if 'watch' in sys.argv[4:]:watch_drive(1)
 if 'full' in sys.argv[4:]:
  def state():return pg.evaluate("()=>__fl()")
  def step(ms=3500):
   pg.clock.run_for(ms)
   if state()['hp']<32 and state()['pots'] and pg.locator('#flPotion').is_enabled() and pg.locator('#flPanel').is_hidden():pg.locator('#flPotion').click()
  def drive(done,n=120):
   for _ in range(n):
    if done():return
    if pg.locator('#flPanel').is_visible():pg.locator('#flPanelClose').click()
    if pg.locator('#flGuide').is_enabled():pg.locator('#flGuide').click()
    step()
   assert done(),state()
  drive(lambda:state()['quest']>=2)
  print(w,'materials delivered',state()['gold'],flush=True)
  pg.locator('[data-panel="gear"]').click();pg.locator('[data-act="merchant"]').click()
  for _ in range(30):
   step(2000)
   if pg.locator('#flPanel').is_visible():break
  assert pg.locator('[data-act="buy:staff"]').is_visible()
  pg.locator('[data-act="buy:staff"]').click();pg.locator('[data-slot="0"]').select_option('staff')
  assert state()['slots'][0]=='staff';pg.locator('#flPanelClose').click()
  drive(lambda:state()['quest']>=3)
  print(w,'rescued and hidden quest done',flush=True)
  if 'watch' in sys.argv[4:]:watch_drive(2)
  drive(lambda:state()['quest']>=4)
  print(w,'ruins guardian defeated',flush=True)
  drive(lambda:state()['kills']['king']>0)
  assert state()['unlockedSlots']==2
  pg.locator('[data-panel="gear"]').click();pg.locator('[data-slot="1"]').select_option('sword');assert state()['slots'][:2]==['staff','sword'];pg.locator('#flPanelClose').click()
  def travel(x,y):
   pg.locator('[data-panel="map"]').click();m=pg.locator('#flPanelBody canvas');r=m.bounding_box();z=min(r['width']/58,r['height']/34)
   m.click(position={'x':(r['width']-58*z)/2+(x+.5)*z,'y':(r['height']-34*z)/2+(y+.5)*z})
   for _ in range(48):
    step(1800)
    if abs(state()['hero']['x']-x)+abs(state()['hero']['y']-y)<=1:return
   assert False,(x,y,state())
  # Gather respawned wood, then actual base upgrades before starting raids.
  for x,y in [(7,24),(11,27)]:
   old_wood=state()['wood'];travel(x,y)
   for _ in range(8):
    if state()['wood']>old_wood:break
    if pg.locator('#flInteract').get_attribute('data-object') in ('wood1','wood2'):pg.locator('#flInteract').click();break
    step(600)
  assert state()['wood']>=2, state()
  def arrive_bastion():
   pg.locator('[data-panel="base"]').click();pg.locator('[data-act="basehome"]').click()
   for _ in range(50):
    step(1200)
    if pg.locator('#flPanel').is_visible() and abs(state()['hero']['x']-24)+abs(state()['hero']['y']-17)<=1:return
   assert False,state()
  arrive_bastion()
  for key in ('towers','guards'):
   pg.locator('[data-act="fort:'+key+'"]').click()
  pg.locator('[data-act="fort:autoRepair"]').click();pg.locator('#flPanelClose').click()
  assert state()['fort']['towers']>=1 and state()['fort']['guards']>=1 and state()['fort']['autoRepair']
  drive(lambda:state()['quest']>=5)
  print(w,'king defeated and fortress prepared',flush=True)
  # Stay near Bastion and let the three real periodic raids run.
  drive(lambda:state()['defense']>=3,n=180)
  drive(lambda:state()['completed'],n=25)
  assert state()['stats']['lifesteal']==0 and state()['unlockedSlots']==2 and state()['defense']==3
  pg.screenshot(path='/tmp/fl-'+str(w)+'-completed.png')
  pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert state()['completed'] and state()['unlockedSlots']==2
  arrive_bastion();pg.locator('[data-act="raid"]').click();assert state()['raidActive'];drive(lambda:state()['patrolRaids']>=1,n=120);assert state()['completed'] and state()['defense']==3
  if 'watch' in sys.argv[4:]:watch_drive(3)
  print(w,'FULL GREEN LANDS actual controls + completed save',state()['deaths'],state()['gold'],flush=True)
  if 'eastwood' in sys.argv[4:]:
   pg.locator('[data-panel="map"]').click();assert pg.locator('[data-act="eastwood"]').is_enabled();pg.locator('[data-act="eastwood"]').click()
   for _ in range(70):
    step(1800)
    if state()['hero']=={'x':50,'y':7}:break
   assert state()['hero']=={'x':50,'y':7},state()
   travel(55,21)
   for _ in range(12):
    if 'eastCache' in state()['claimed']:break
    if pg.locator('#flInteract').get_attribute('data-object')=='eastCache':pg.locator('#flInteract').click();break
    step(800)
   assert 'eastCache' in state()['claimed'] and state()['hero']['x']>=47,state()
   pg.screenshot(path=f'/tmp/fl173-{w}-eastwood.png')
   at=state()['hero'];pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert state()['hero']==at and 'eastCache' in state()['claimed']
   Path('dist/qa173/real-completed-save.json').write_text(pg.evaluate("()=>localStorage.getItem('lb_forgotten_lands_v1')"))
   arrive_bastion();assert state()['hero']['x']<47
   print(w,'Eastwood real walk, chest, save reload, return',flush=True);pg.locator('#flPanelClose').click()

 pg.locator('#flBack').click();assert pg.locator('#realmBtn').is_visible()
 assert not errs,errs
 print(w,locale,'actual mobile controls, guide combat, first quest, map, 10 stats, 7 regions, save/resume, original menu',flush=True);b.close()
