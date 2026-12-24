"""Real browser progression through DF from the actual completed Green Lands run."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
assert json.loads(raw)['completed']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def green():return pg.evaluate('()=>__fl()')
 def df():return pg.evaluate('()=>__df()')
 pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresthome]').click()
 for _ in range(90):
  pg.clock.run_for(1500)
  if green()['hero']=={'x':23,'y':18}:break
 assert green()['hero']=={'x':23,'y':18}
 pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresttravel]').click()
 pg.locator('#dfWorld').wait_for(state='visible');assert df()['local']['stage']==0 and df()['hero']['pet'] is None
 pg.screenshot(path=f'/tmp/df183-{w}-arrival.png')
 legacy=pg.evaluate("localStorage.getItem('lb_forgotten_lands_v1')")
 before=pg.evaluate("JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))")
 assert before['activeRegion']=='deadforest'
 # Actual guide, movement and combat; all five stages. Reload while mid-story.
 last_stage=0;reloaded=False
 for i in range(220):
  st=df();s=st['local'];hero=st['hero']
  if s['completed']:break
  if hero['hp']<50 and hero['pots']>0 and pg.locator('#dfPotion').is_enabled():pg.locator('#dfPotion').click()
  if i%3==0:pg.locator('#dfGuide').click()
  pg.clock.run_for(1800)
  st=df();s=st['local']
  if s['stage']!=last_stage:
   print(w,'stage',s['stage'],'tick',s['tick'],'hero',st['hero']['hp'],flush=True);last_stage=s['stage'];pg.screenshot(path=f'/tmp/df183-{w}-stage-{last_stage}.png')
  if s['stage']==2 and not reloaded:
   pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');assert df()['local']['stage']==2;reloaded=True
  ent=next(m for m in s['mobs'] if m['kind']=='ancientEnt')
  if ent.get('pending') and i%2==0:pg.screenshot(path=f'/tmp/df183-{w}-ent-warning.png')
 else:raise AssertionError(('not completed',df(),errors))
 st=df();assert st['local']['stage']==5 and st['local']['kills']['ancientEnt']==1 and st['hero']['pet']['kind']=='forestWisp' and st['hero']['unlockedSlots']==2
 pg.locator('#dfWorld [data-panel=regions]').click();pg.locator('#dfWorld [data-act=home]').click()
 for _ in range(90):
  pg.clock.run_for(1500)
  if df()['local']['hero']=={'x':23,'y':18}:break
 assert df()['local']['hero']=={'x':23,'y':18}
 pg.locator('#dfWorld [data-panel=regions]').click();pg.locator('#dfWorld [data-act=travel]').click();pg.locator('#flWorld').wait_for(state='visible')
 world=pg.evaluate("JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))")
 assert world['activeRegion']=='green' and world['hero']['pet']['kind']=='forestWisp' and world['regions']['deadforest']['completed']
 assert pg.evaluate("localStorage.getItem('lb_forgotten_lands_v1')")==legacy
 assert world['regions']['green']['tick']==before['regions']['green']['tick']
 pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresttravel]').click();pg.locator('#dfWorld').wait_for(state='visible')
 assert df()['local']['stage']==5 and df()['hero']['pet']['kind']=='forestWisp'
 pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');assert df()['local']['completed']
 assert not errors,errors
 print(w,locale,'PASS real Green→Dead Forest stages, pet, return, revisit, resume, legacy preserved',flush=True)
 b.close()
