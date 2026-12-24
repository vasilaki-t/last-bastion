"""Real natural Frost completed save: practice only; no game state writes after seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import os,json,sys
ROOT=Path(__file__).resolve().parents[1];w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
raw=(ROOT/'tools/fixtures/frost-practice/natural-frost-complete-v2.json').read_text()
assert json.loads(raw)['regions']['winter']['completed']
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'dist')))
Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_address[1])+'/debug-view.html'
albumkey='lb_fl_adventure_ledger_v1'
legacy='{"v":1,"stealth":{"west":56}}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)

 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
 pg.goto(url);pg.evaluate('([raw,legacy,key])=>{localStorage.setItem("lb_tut","1");localStorage.setItem("lb_settings",JSON.stringify({story:false,view:"2d"}));localStorage.setItem("lb_forgotten_world_v2",raw);localStorage.setItem(key,legacy)}',[raw,legacy,albumkey]);pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
 def live():return pg.evaluate('()=>__frost()')
 def storage():return pg.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes('forgotten')).sort().map(k=>[k,localStorage.getItem(k)]))")
 pg.locator('#frostWorld [data-panel=journal]').click()
 before=live();saved=storage();assert before['local']['completed'] and before['hero']['unlockedSlots']==4
 start=pg.locator('#frostWorld [data-act=practice]');start.click();q=pg.locator('.frostPractice');q.wait_for();assert live()==before;saved=storage();assert pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==legacy;pg.clock.run_for(270)
 assert q.get_attribute('data-status')=='playing'
 assert q.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
 pg.wait_for_function("()=>[...document.querySelectorAll('.fpTile img:not([hidden])')].every(e=>e.complete&&e.naturalWidth>0)")
 pg.screenshot(path=str(ROOT/'dist'/f'practice-{w}.png'))
 assert live()==before and storage()==saved
 # Abandon at first warning and compare exact saved envelope, no reward.
 pg.clock.run_for(800);pg.locator('[data-fp-action=exit]').click();assert q.count()==0 and live()==before and storage()==saved
 start.click();pg.clock.run_for(150)
 for _ in range(100):
  if q.get_attribute('data-status')!='playing':break
  pg.clock.run_for(135)
 assert q.get_attribute('data-status')=='lost'
 lost_tick=int(q.get_attribute('data-tick'));assert pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==legacy;assert live()==before and storage()==saved
 pg.locator('[data-fp-action=exit]').click();start.click();pg.clock.run_for(150)
 # Actual UI taps and native timing; choose safe indicated tiles.
 last=0
 for i in range(500):
  if q.get_attribute('data-status')!='playing':break
  state=pg.evaluate("""()=>{const tiles=[...document.querySelectorAll('.fpTile')].map(e=>({x:+e.dataset.x,y:+e.dataset.y,wall:e.dataset.wall==='true',bad:e.dataset.warning==='true',hero:e.dataset.hero==='true',boss:e.dataset.boss==='true'}));return {tiles,hero:tiles.find(t=>t.hero),boss:tiles.find(t=>t.boss),hp:document.querySelector('[data-fp-hp]').textContent,pots:document.querySelector('[data-fp-action=potion]').disabled}}""")
  hero=state['hero'];boss=state['boss'];tick=int(q.get_attribute('data-tick'))
  if hero and boss:
   dist=lambda a,b:abs(a['x']-b['x'])+abs(a['y']-b['y'])
   opts=[t for t in state['tiles'] if not t['wall'] and not t['bad'] and dist(t,hero)==1]
   opts.sort(key=lambda t:dist(t,boss))
   if opts and (hero['bad'] or dist(hero,boss)>1 and dist(opts[0],boss)<dist(hero,boss)):
    x,y=opts[0]['x']-hero['x'],opts[0]['y']-hero['y'];pg.locator(f'[data-fp-dir="{x},{y}"]').click()
   elif not state['pots']:
    hp,maxhp=map(int,state['hp'].split()[-1].split('/'))
    if hp<maxhp*.45:pg.locator('[data-fp-action=potion]').click()
  pg.clock.run_for(135)
 assert q.get_attribute('data-status')=='won',(q.get_attribute('data-status'),q.inner_text())
 won_tick=int(q.get_attribute('data-tick'));medalRaw=pg.evaluate('(k)=>localStorage.getItem(k)',albumkey);assert json.loads(medalRaw)=={'v': 3, 'stealth': {'west': 56}, 'caravan': {}, 'trials': {'frost-dragon': True}};assert live()==before and storage()==saved
 pg.locator('[data-fp-action=exit]').click();assert live()==before and storage()==saved
 # Reload in practice: the normal world pagehide save may advance its CAS revision,
 # but it must not contain practice's HP, kill, ticks, or wallet.
 start.click();pg.clock.run_for(1500);pg.reload();assert storage()==saved and pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==medalRaw;pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible');pg.locator('#frostWorld [data-panel=journal]').click()
 assert q.count()==0 and live()==before,(live(),before)
 assert storage()==saved and pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==medalRaw
 assert pg.locator('[data-trial-medal="frost-dragon"][data-earned=true]').count()==1
 assert not errs,errs
 print(f'{w}×{h} {locale}: actual Frost practice idle lost {lost_tick} ticks, warning evasion won {won_tick}; abandon/loss/win all exact unchanged live snapshot and storage bytes; reload restored original world; no page errors')
 b.close()
