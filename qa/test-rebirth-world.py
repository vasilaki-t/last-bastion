"""Integrated native #213 actual game UI with naturally completed seven-region v3 save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json,math
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()+('?en' if lang=='en' else '')
seed=json.loads(raw);assert seed['v']==3 and seed['activeRegion']=='chaos' and seed['hero']['unlockedSlots']==5 and seed['regions']['chaos']['completed']
key='lb_forgotten_world_v2';backup=key+'_backup'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);page=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce',accept_downloads=True).new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.clock.install()
 page.add_init_script("if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")")
 page.goto(html);page.locator('#forgottenBtn').click();page.locator('#chaosWorld').wait_for(state='visible')
 def btn(s):return page.locator('#chaosWorld [data-act="rebirth:'+s+'"]')
 def act(s):btn(s).click()
 def storage():return page.evaluate("(keys)=>keys.map(k=>localStorage.getItem(k))",[key,backup])
 def world():return json.loads(storage()[0])
 def open_regions():page.locator('#chaosWorld [data-panel=regions]').click()
 open_regions();before=storage();act('open');act('boon-vigor')
 if btn('save').count():
  act('save');before=storage();act('boon-vigor')
 assert page.locator('[data-rebirth-preview]').count()==1 and page.locator('[data-rebirth-stats]>div').count()==10
 assert btn('confirm').is_disabled()
 page.clock.run_for(1800);assert storage()==before
 # Actual downloaded backup, exact validated current world, not fake placeholder.
 with page.expect_download() as d:act('export')
 downloaded=d.value.path().read_text();assert json.loads(downloaded)==world()
 assert btn('confirm').is_disabled();act('ack');assert btn('confirm').is_enabled()
 act('boon-precision');assert btn('confirm').is_disabled() and btn('ack').count()==0
 act('cancel');assert storage()==before and world()['v']==3
 act('open');act('boon-resolve');assert btn('confirm').is_disabled()
 preview=page.locator('[data-rebirth-preview]').inner_text();assert ('Новый цикл 1' if lang=='ru' else 'New cycle 1') in preview
 page.screenshot(path=f'/tmp/rebirth213-{w}-preview.png')
 with page.expect_download() as d:act('export')
 downloaded=d.value.path().read_text();prev=world();assert json.loads(downloaded)==prev
 act('ack');assert btn('confirm').is_enabled();act('confirm')
 page.locator('#flWorld').wait_for(state='visible');new=world();assert new['v']==4 and new['cycle']=='1' and new['boon']=='resolve' and new['revision']==prev['revision']+1
 assert new['active']['activeRegion']=='green' and list(new['active']['regions'])==['green'];hero=new['active']['hero'];assert hero['unlockedSlots']==1 and hero['slots']==['sword',None,None,None,None] and not hero['gear'] and hero['pet'] is None and hero['stats']['lifesteal']==0
 caps={'health':30,'physical':16,'magic':16,'crush':16,'armor':12,'regen':6,'attackSpeed':12,'moveSpeed':8,'critDamage':12,'lifesteal':0}
 for stat,cap in caps.items():assert hero['stats'][stat]==min(cap,prev['hero']['stats'][stat]//4+(3 if stat=='armor' else 0))
 assert new['history']['recent'][0]['cycle']=='0' and new['history']['recent'][0]['stats']==prev['hero']['stats']
 assert new['history']['best']==prev['hero']['stats']
 page.locator('#flBack').click();assert page.locator('#forgottenBtn').is_visible()
 # Main menu resume must retain cycle and history. No further reset.
 page.reload()
 # Wait for native navigator.locks release across document navigation (real async, not virtual game clock).
 page.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 page.locator('#forgottenBtn').click();page.clock.run_for(300);page.locator('#flWorld').wait_for(state='visible')
 current=world();assert current['v']==4 and current['cycle']=='1' and current['history']==new['history'] and current['active']['hero']['unlockedSlots']==1
 for section in ['gear','stats','journal','map','regions','base']:
  page.locator('#flWorld [data-panel='+section+']').click();assert page.locator('#flPanel').is_visible()
  assert page.locator('#flPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth')
  if section in ['stats','regions']:
   hist=page.locator('#flWorld [data-rebirth-summary]');assert hist.count()==1 and ('1' in hist.inner_text());assert ('Цикл' in hist.inner_text() or 'cycle' in hist.inner_text().lower() or 'перерожд' in hist.inner_text().lower() or 'rebirth' in hist.inner_text().lower())
  page.locator('#flPanelClose').click()
 before_tick=page.evaluate('()=>__fl().tick')
 page.locator('#flGuide').click()
 hero_factor=1/(1+.45/7);enemy_factor=1+.85/7
 weapon_ok=False;enemy_ok=False
 for i in range(450):
  a=page.evaluate('()=>__fl()');page.clock.run_for(135);z=page.evaluate('()=>__fl()')
  if z['tick']!=a['tick']+1:continue
  prior={m['id']:m for m in a['mobs']}
  for m in z['mobs']:
   m0=prior.get(m['id'])
   if not m0 or not 0<m['hp']<m0['hp']:continue
   level=1+math.floor(math.sqrt(a['xp']/35))
   expected=(7+(a['weaponLevels']['sword']-1)*4+a['stats']['physical']*1.25+level+(a['stats']['critDamage']*.75 if z['tick']%5==0 else 0))*hero_factor
   if abs(m0['hp']-m['hp']-expected)<1e-7:weapon_ok=True
  loss=a['hp']-z['hp']
  if z['tick']%3!=0 and loss>0:
   expected=max(1,4/(1+a['stats']['armor']/12))*enemy_factor
   if abs(loss-expected)<1e-7:enemy_ok=True
  if weapon_ok and enemy_ok:break
  if i%30==0:page.locator('#flGuide').click()
 assert page.evaluate('()=>__fl().tick')>before_tick and weapon_ok and enemy_ok,('damage factor verification',weapon_ok,enemy_ok)
 print(w,'actual new Green weapon and enemy damage factors observed',flush=True)
 page.locator('#flBack').click();page.locator('#forgottenBtn').click();page.locator('#flWorld').wait_for(state='visible')
 assert world()['history']==new['history'] and world()['cycle']=='1' and not errors,errors
 page.screenshot(path=f'/tmp/rebirth213-{w}-green-cycle1.png')
 print(w,lang,'PASS actual v3 preview/cancel bytes, export exactly, boon change invalidates acknowledgment, explicit confirmation v4 actual Green cycle1, six panels, play and resume/history/reload',flush=True);b.close()
