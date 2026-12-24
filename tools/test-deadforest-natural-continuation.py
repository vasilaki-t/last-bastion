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
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1')&&!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps((Path(__file__).resolve().parent/'fixtures/early-region/natural-green-complete.json').read_text())+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def snap():return pg.evaluate('__fl()')
 def click(sel):pg.locator(sel).tap()
 def output(name):print(name,snap()['quest'],snap()['kills']['wolf'],snap()['hero'],pg.locator('#flQuest').inner_text(),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-{name}.png'))

 # The seed is an exact save earned by the preceding actual native Green run.
 def step(ms=1350):pg.clock.run_for(ms)
 green=snap();assert green['completed'] and green['defense']==3
 print('NATURAL GREEN COMPLETE',green['quest'],green['slots'],green['weaponLevels'],green['gold'],green['crystals'],flush=True)
 # Export exactly the runtime's earned save, never mutate. Useful reproducible native continuation.
 raw=pg.evaluate("localStorage.getItem('lb_forgotten_world_v2')||localStorage.getItem('lb_forgotten_lands_v1')")
 assert raw
 click('#flWorld [data-panel=regions]')
 if pg.locator('#flPanelBody [data-act=foresttravel]').is_disabled():
  click('#flPanelBody [data-act=foresthome]')
  for i in range(30):step()
  click('#flWorld [data-panel=regions]')
 assert pg.locator('#flPanelBody [data-act=foresttravel]').is_enabled();click('#flPanelBody [data-act=foresttravel]');pg.locator('#dfWorld').wait_for(state='visible')
 def ds():return pg.evaluate('__df()')
 def dprint(label):
  z=ds();l=z['local'];h=z['hero'];print('DF',label,'stage',l['stage'],'tick',l['tick'],'pos',l['hero'],'hp',h['hp'],'gold',h['gold'],'crystals',h['crystals'],'deaths',h['deaths'],'slots',h['slots'],'pet',h.get('pet'),'quest',pg.locator('#dfQuest').inner_text(),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-df-{label}.png'))
 z=ds();assert z['local']['stage']==0 and z['hero']['slots'][:2]==green['slots'][:2] and not z['hero'].get('pet')
 dprint('entry')
 # Actual shop route and paid upgrade, preserving current story objective.
 click('#dfWorld [data-panel=gear]');assert pg.locator('#dfPanelBody [data-act=merchant]').is_visible()
 click('#dfPanelBody [data-act=merchant]')
 for i in range(80):
  pg.clock.run_for(1350)
  if pg.locator('#dfPanel').is_visible():break
 btn=pg.locator('#dfPanelBody [data-act="upgrade:staff"]');assert btn.is_enabled()
 btn.scroll_into_view_if_needed();before_scroll=pg.locator('#dfPanelBody').evaluate('e=>e.scrollTop');before=ds();btn.tap();after=ds();after_scroll=pg.locator('#dfPanelBody').evaluate('e=>e.scrollTop');assert abs(before_scroll-after_scroll)<=3 and before_scroll>100,(before_scroll,after_scroll);print('DF same-panel upgrade scroll',before_scroll,after_scroll,flush=True);assert after['hero']['weaponLevels']['staff']==before['hero']['weaponLevels']['staff']+1 and before['hero']['crystals']-after['hero']['crystals']==8
 print('DF actual staff upgrade cost8',before['hero']['crystals'],after['hero']['crystals'],flush=True)
 # Actual panel switch from deep upgrade row; inspect whether journal starts at inherited scroll.
 old=pg.locator('#dfPanelBody').evaluate('e=>e.scrollTop');click('#dfWorld [data-panel=journal]');new=pg.locator('#dfPanelBody').evaluate('e=>e.scrollTop')
 print('DF actual panel switch gear scroll',old,'journal scroll',new,flush=True)
 if 'candidate' in asset.stem:
  assert new==0 and old>100
  r=pg.locator('#dfPanelBody').bounding_box();go=pg.locator('#dfPanelBody [data-act=guide]').bounding_box();assert r['y']<=go['y'] and go['y']+go['height']<=r['y']+r['height'],(r,go)
  assert ('Unfamiliar forest' if lang.startswith('en') else 'Чужой лес') in pg.locator('#dfPanelBody [data-act=guide]').inner_text()
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-df-journal-switch.png'))
 click('#dfPanelBody [data-act=guide]')
 last=-1
 for i in range(700):
  z=ds();l=z['local'];h=z['hero']
  if l['stage']!=last:last=l['stage'];dprint('stage'+str(last))
  if l['completed']:break
  if pg.locator('#dfPanel').is_visible():click('#dfPanelClose')
  if pg.locator('#dfGuide').is_enabled():click('#dfGuide')
  if h['hp']<50 and h['pots'] and pg.locator('#dfPotion').is_enabled():click('#dfPotion')
  if pg.locator('#dfAbility').is_enabled() and l['stage']>=2 and i%5==0:click('#dfAbility')
  pg.clock.run_for(1350)
  if ds()['hero']['deaths']>h['deaths']:dprint('death'+str(ds()['hero']['deaths']))
 assert ds()['local']['completed'] and ds()['hero'].get('pet'),ds()
 dprint('pet-unlocked');done=ds()
 click('#dfWorld [data-panel=journal]');j=pg.locator('#dfPanelBody [data-act=contracts]')
 assert ('Выполнено: 0' if lang.startswith('ru') else 'Completed: 0') in j.inner_text()
 click('#dfPanelBody [data-act=contracts]');board=pg.locator('#dfPanelBody')
 assert ('Каталог:' if lang.startswith('ru') else 'Catalog:') in board.inner_text() and ('Выполнено: 0' if lang.startswith('ru') else 'Completed: 0') in board.inner_text()
 offers=board.locator('[data-df-contract-id]');assert offers.count()==4
 contract=offers.first.get_attribute('data-df-contract-id');print('DF actual board header',board.locator('article').first.inner_text(),'offers',offers.count(),flush=True)
 offers.first.locator('[data-act^="contractaccept:"]').tap();assert ds()['local']['contracts']['active']['id']==contract
 click('#dfPanelClose');done=ds()
 # Actual portal/home route and return to Green, then revisit exact forest.
 click('#dfWorld [data-panel=regions]');click('#dfPanelBody [data-act=home]')
 for i in range(100):
  pg.clock.run_for(1350);z=ds()
  if z['local']['hero']=={'x':23,'y':18}:break
 click('#dfWorld [data-panel=regions]');assert pg.locator('#dfPanelBody [data-act=travel]').is_enabled()
 click('#dfPanelBody [data-act=travel]');pg.locator('#flWorld').wait_for(state='visible');assert snap()['completed'] and snap()['slots'][:2]==done['hero']['slots'][:2]
 click('#flWorld [data-panel=regions]');click('#flPanelBody [data-act=foresttravel]');pg.locator('#dfWorld').wait_for(state='visible');assert ds()['local']['stage']==5 and ds()['hero'].get('pet') and ds()['local']['contracts']['active']['id']==contract
 click('#dfBack');click('#forgottenBtn');pg.locator('#dfWorld').wait_for(state='visible');assert ds()['local']['stage']==5 and ds()['hero'].get('pet') and ds()['local']['contracts']['active']['id']==contract
 print('PASS natural Green→Dead Forest full story, real shop, pet unlock, return/revisit/reload',flush=True)
 assert not errs,errs;b.close()
