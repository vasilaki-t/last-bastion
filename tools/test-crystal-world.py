"""Actual browser progression: a previously completed Forest save enters Crystal, earns third slot, returns and resumes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='deadforest' and seed['regions']['deadforest']['completed'] and seed['hero']['unlockedSlots']==2
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(15000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def snap(r):return pg.evaluate('()=>__'+r+'()')
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def to_home(r):
  nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if snap(r)['local']['hero']=={'x':23,'y':18}:break
  assert snap(r)['local']['hero']=={'x':23,'y':18}
 def merchant():
  nav('cm','gear');act('cm','merchant')
  pg.locator('#cmPanel').wait_for(state='visible',timeout=15000)
 to_home('df');nav('df','regions');act('df','crystaltravel')
 pg.locator('#cmWorld').wait_for(state='visible')
 assert snap('cm')['local']['stage']==0 and snap('cm')['hero']['unlockedSlots']==2
 world=pg.evaluate("JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))")
 assert world['activeRegion']=='crystal' and 'crystal' in world['regions']
 backup=pg.evaluate("JSON.parse(localStorage.getItem('lb_forgotten_world_v2_backup'))")
 assert 'crystal' in backup['regions']
 pg.screenshot(path=f'/tmp/cm-{w}-arrival.png')
 # Acquire potions with existing earned wallet through the real shop.
 nav('cm','gear');act('cm','merchant')
 for _ in range(30):
  pg.clock.run_for(1000)
  if pg.locator('#cmPanel').is_visible(): break
 assert pg.locator('#cmPanel').is_visible()
 for _ in range(9-snap('cm')['hero']['pots']):act('cm','buy:potion')
 pg.locator('#cmPanelClose').click()
 stage=0;reloaded=False
 for i in range(420):
  st=snap('cm');s=st['local'];hero=st['hero']
  if s['completed']:break
  assert hero['unlockedSlots']==2
  if hero['hp']<65 and hero['pots']>0 and pg.locator('#cmPotion').is_enabled():pg.locator('#cmPotion').click()
  if i%3==0:pg.locator('#cmGuide').click()
  pg.clock.run_for(1800)
  st=snap('cm');s=st['local']
  if s['stage']!=stage:
   stage=s['stage'];print(w,'stage',stage,'tick',s['tick'],'hp',st['hero']['hp'],flush=True);pg.screenshot(path=f'/tmp/cm-{w}-stage-{stage}.png')
  if stage==2 and not reloaded:
   pg.locator('#cmBack').click();pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible')
   assert snap('cm')['local']['stage']==2;reloaded=True
  titan=next(m for m in s['mobs'] if m['kind']=='stoneTitan')
  if titan.get('pending') and i%2==0:pg.screenshot(path=f'/tmp/cm-{w}-titan-warning.png')
 else:raise AssertionError(('not completed',snap('cm'),errors))
 st=snap('cm');assert st['local']['stage']==5 and st['local']['kills']['stoneTitan']==1 and st['hero']['pet']['kind']=='forestWisp' and st['hero']['unlockedSlots']==3
 nav('cm','gear');act('cm','merchant')
 for _ in range(40):
  pg.clock.run_for(1000)
  if pg.locator('#cmPanel').is_visible():break
 assert pg.locator('#cmPanel').is_visible()
 if 'hammer' not in snap('cm')['hero']['owned']:act('cm','buy:hammer')
 act('cm','equip:2:hammer');assert snap('cm')['hero']['slots'][2]=='hammer'
 pg.locator('#cmPanelClose').click();to_home('cm');nav('cm','regions');act('cm','travel')
 pg.locator('#dfWorld').wait_for(state='visible');assert snap('df')['hero']['slots'][2]=='hammer'
 to_home('df');nav('df','regions');act('df','travel');pg.locator('#flWorld').wait_for(state='visible');assert snap('fl')['slots'][2]=='hammer'
 nav('fl','regions');act('fl','foresthome')
 for _ in range(90):
  pg.clock.run_for(1500)
  if snap('fl')['hero']=={'x':23,'y':18}:break
 nav('fl','regions');act('fl','foresttravel');pg.locator('#dfWorld').wait_for(state='visible')
 to_home('df');nav('df','regions');act('df','crystaltravel');pg.locator('#cmWorld').wait_for(state='visible')
 assert snap('cm')['local']['completed'] and snap('cm')['hero']['slots'][2]=='hammer'
 pg.locator('#cmBack').click();pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible')
 assert snap('cm')['local']['completed'] and snap('cm')['hero']['slots'][2]=='hammer'
 assert not errors,errors
 print(w,locale,'PASS actual Forest → Crystal → Titan → third weapon → Forest → Green → Crystal, reload',flush=True)
 b.close()
