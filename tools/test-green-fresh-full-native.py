from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys, threading, functools, json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w=int(sys.argv[1]); lang=sys.argv[2]; asset=Path(sys.argv[3]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']); pg=b.new_context(viewport={'width':w,'height':int(sys.argv[4]) if len(sys.argv)>4 else (700 if w<500 else 844)},locale=lang,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def snap():return pg.evaluate('__fl()')
 def click(sel):pg.locator(sel).tap()
 def output(name):print(name,snap()['quest'],snap()['kills']['wolf'],snap()['hero'],pg.locator('#flQuest').inner_text(),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-{name}.png'))
 ru=lang.startswith('ru'); wolf='Волки' if ru else 'Wolves'
 assert wolf+' 0/3' in pg.locator('#flQuestText').inner_text()
 output('start')
 for i in range(3):
  before=snap()['kills']['wolf'];click('#flGuide')
  for _ in range(150):
   pg.clock.run_for(1350)
   if snap()['kills']['wolf']>before:break
  assert snap()['kills']['wolf']>before
  assert wolf+' '+str(i+1)+'/3' in pg.locator('#flQuestText').inner_text()
  output('wolf'+str(i+1))
 assert pg.locator('#flGuide').inner_text()==('Сдать' if ru else 'Report')
 assert ('Старейшина' if ru else 'Elder') in pg.locator('#flGuide').get_attribute('aria-label')
 click('#flGuide')
 for _ in range(100):
  pg.clock.run_for(1350)
  if snap()['quest']==1:break
 assert snap()['quest']==1
 output('smith')
 ore='Руда' if ru else 'Ore'; wood='Дерево' if ru else 'Wood'
 assert pg.locator('#flQuestText').inner_text()==ore+' 0/3 · '+wood+' 0/2'
 before=snap();click('#flWorld [data-panel=journal]');assert pg.locator('[data-story-progress]').inner_text()==ore+' 0/3 · '+wood+' 0/2';assert snap()==before;click('#flPanelClose')
 # Actual route for resources; progress updates on collection, no fixture mutation.
 for kind,need in [('ore',3),('wood',2)]:
  for i in range(need):
   before=snap()[kind];click('#flGuide')
   for _ in range(150):
    pg.clock.run_for(1350)
    if snap()['hp']<38 and snap()['pots'] and pg.locator('#flPotion').is_enabled():click('#flPotion')
    if snap()[kind]>before:break
   assert snap()[kind]>before
   assert (ore if kind=='ore' else wood)+' '+str(i+1)+'/'+str(need) in pg.locator('#flQuestText').inner_text()
   output(kind+str(i+1))
 assert pg.locator('#flGuide').inner_text()==('Сдать' if ru else 'Report');assert ('Кузнец' if ru else 'Smith') in pg.locator('#flGuide').get_attribute('aria-label')
 output('smith-ready')
 def step(ms=1350):
  before=snap();pg.clock.run_for(ms)
  st=snap()
  if st['deaths']>before['deaths']:
   print('ACTUAL DEATH respawn',before['hero'],before['hp'],before['gold'],'->',st['hero'],st['hp'],st['gold'],pg.locator('#flToast').inner_text(),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-death.png'))
  if st['hp']<38 and st['pots'] and pg.locator('#flPanel').is_hidden() and pg.locator('#flPotion').is_enabled():click('#flPotion')
 def drive(done,n=160):
  for i in range(n):
   if done():return
   if pg.locator('#flPanel').is_visible():click('#flPanelClose')
   if pg.locator('#flGuide').is_enabled():click('#flGuide')
   step()
  raise AssertionError(('drive exhausted',snap()['quest'],snap()['hero'],snap()['hp'],snap()['deaths'],pg.locator('#flQuest').inner_text(),pg.locator('#flMarker').inner_text(),pg.locator('#flToast').inner_text()))
 def report(label):
  st=snap();print('JOURNEY',label,'tick',st['tick'],'sim seconds',round(st['tick']*.135,1),'hero',st['hero'],'hp',st['hp'],'gold',st['gold'],'deaths',st['deaths'],'slots',st['slots'],flush=True);output(label)
 drive(lambda:snap()['quest']>=2);report('materials-delivered')
 before_panel=snap();click('#flWorld [data-panel=gear]'); assert snap()==before_panel; print('gear panel first viewport',pg.locator('#flPanelBody').inner_text()[:500],flush=True)
 route=pg.locator('[data-act=merchant]').bounding_box();panel=pg.locator('#flPanelBody').bounding_box()
 print('merchant CTA visibility',route,'panel',panel,flush=True)
 if 'candidate' in asset.stem:
  assert panel['y']<=route['y'] and route['y']+route['height']<panel['y']+panel['height']
  assert pg.locator('[data-act="buy:staff"]').is_disabled()
  assert ('Покупки у торговца' if ru else 'Buy at the merchant') in pg.locator('[data-act="buy:staff"]').inner_text()
  assert pg.locator('[data-gear-services]').count()==1
  assert pg.locator('#flPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth')
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-gear-service.png'))
 click('[data-act=merchant]')
 for _ in range(60):
  step()
  if pg.locator('#flPanel').is_visible():break
 assert pg.locator('[data-act="buy:staff"]').is_enabled()
 if 'candidate' in asset.stem:
  assert ('Рядом' if ru else 'Nearby') in pg.locator('[data-act=merchant]').inner_text()
  assert ('Покупки у торговца' if ru else 'Buy at the merchant') not in pg.locator('[data-act="buy:staff"]').inner_text()
 click('[data-act="buy:staff"]');pg.locator('[data-slot="0"]').select_option('staff');assert snap()['slots'][0]=='staff';click('#flPanelClose');report('staff-equipped')
 drive(lambda:snap()['quest']>=3);report('rescued-hidden-quest')
 drive(lambda:snap()['quest']>=4);report('guardian-defeated')
 drive(lambda:snap()['kills']['king']>0);assert snap()['unlockedSlots']==2;report('king-defeated')
 click('#flWorld [data-panel=gear]');pg.locator('[data-slot="1"]').select_option('sword');assert snap()['slots'][:2]==['staff','sword'];click('#flPanelClose');report('two-real-weapons')

 # Upgrade staff using earned crystals and the visible smith route.
 click('#flWorld [data-panel=gear]');click('[data-act=smith]')
 drive_to_smith=0
 for i in range(150):
  step()
  if pg.locator('#flPanel').is_visible():break
 assert pg.locator('[data-act="weapon:staff"]').is_enabled()
 prev=snap();click('[data-act="weapon:staff"]');after=snap();assert after['weaponLevels']['staff']==prev['weaponLevels']['staff']+1 and after['crystals']==prev['crystals']-4
 print('ACTUAL smith upgrade',prev['crystals'],'->',after['crystals'],after['weaponLevels'],flush=True);click('#flPanelClose')
 drive(lambda:snap()['quest']>=5);report('king-reported')
 click('#flWorld [data-panel=base]');print('BASE PANEL top first viewport',pg.locator('#flPanelBody').inner_text()[:700],flush=True)
 print('base layout',pg.evaluate("""()=>{let p=document.getElementById('flPanelBody'),r=p.getBoundingClientRect();return {panel:r.toJSON(),scrollHeight:p.scrollHeight,controls:[...p.querySelectorAll('[data-act]')].map(e=>({act:e.dataset.act,r:e.getBoundingClientRect().toJSON(),disabled:e.disabled,txt:e.textContent.slice(0,70)}))}}"""),flush=True)
 if 'candidate' in asset.stem:
  assert pg.locator('#flPanelBody').evaluate('e=>e.scrollTop')==0
  panel=pg.locator('#flPanelBody').bounding_box()
  for act in ('basehome','raid','fort:autoRepair'):
   r=pg.locator(f'[data-act="{act}"]').bounding_box();assert panel['y']<=r['y'] and r['y']+r['height']<=panel['y']+panel['height'],(act,r,panel)
  assert pg.locator('[data-base-actions]').is_visible()
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-base-panel.png'))
 if pg.locator('[data-act="fort:autoRepair"]').is_disabled():
  click('[data-act=basehome]')
  for i in range(100):
   step()
   if pg.locator('#flPanel').is_visible():break
  if pg.locator('#flPanel').is_hidden():click('#flWorld [data-panel=base]')
 print('near base',snap()['hero'],pg.locator('[data-act="fort:autoRepair"]').is_enabled(),flush=True)
 if pg.locator('[data-act="fort:autoRepair"]').is_enabled():click('[data-act="fort:autoRepair"]')
 if pg.locator('[data-act=raid]').is_enabled():click('[data-act=raid]')
 else:click('#flPanelClose')
 for i in range(300):
  if snap()['completed']:break
  if pg.locator('#flPanel').is_visible():click('#flPanelClose')
  if pg.locator('#flGuide').is_enabled():click('#flGuide')
  step()
  if i%30==0:report('defense'+str(i))
 report('defense-done');assert snap()['completed'],snap()
 before=snap();click('#flBack');click('#forgottenBtn');pg.locator('#flWorld').wait_for(state='visible');after=snap();assert before['quest']==after['quest'] and before['slots']==after['slots'] and before['kills']==after['kills']
 assert not errs,errs
 print('PASS actual fresh full first five quest stages to King and second weapon, persisted progress',flush=True)
 b.close()
