"""Use naturally completed Marsh save, actual regional travel and map controls.
No gameplay state writes after original seed. Practice is isolated, no rewards."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import os,json,sys,re
ROOT=Path(__file__).resolve().parents[1];w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
raw=(ROOT/'tools/fixtures/crystal-tactical/natural-marsh-complete-v2.json').read_text()
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'dist')))
Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_address[1])+'/debug-view.html'
albumkey='lb_fl_adventure_ledger_v1'
legacy='{"v":2,"stealth":{"east":156},"caravan":{"ore:return":true}}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)

 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(url);pg.evaluate('([raw,legacy,key])=>{localStorage.setItem("lb_tut","1");localStorage.setItem("lb_settings",JSON.stringify({story:false,view:"2d"}));localStorage.setItem("lb_forgotten_world_v2",raw);localStorage.setItem(key,legacy)}',[raw,legacy,albumkey]);pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
 def nav(region,panel):pg.locator(f'#{region}World [data-panel={panel}]').click()
 nav('marsh','regions');pg.locator('#marshWorld [data-act=travel]').click();pg.locator('#cmWorld').wait_for(state='visible')
 def live():return pg.evaluate('()=>__cm()')
 def storage():return pg.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes('forgotten')).sort().map(k=>[k,localStorage.getItem(k)]))")
 def openboard():nav('cm','journal');pg.locator('#cmWorld [data-act=contracts]').click()
 openboard();start=pg.locator('#cmWorld [data-act=tactical]');assert start.is_disabled(),'must actually reach Keeper'
 # Actual map route to Keeper cell 21,18 (legal neighbor of 21,17).
 pg.locator('#cmPanelClose').click();nav('cm','map');m=pg.locator('#cmMapCanvas')
 x,y=m.evaluate('''(m)=>{const r=m.getBoundingClientRect(),cs=getComputedStyle(m),l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,rr=parseFloat(cs.borderRightWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0,z=Math.min(m.width/48,m.height/34),dx=(m.width-48*z)/2,dy=(m.height-34*z)/2;return [r.left+l+(21.5*z+dx)*(r.width-l-rr)/m.width,r.top+t+(18.5*z+dy)*(r.height-t-bb)/m.height]}''')
 pg.mouse.click(x,y);assert not pg.locator('#cmPanel').is_visible()
 for _ in range(50):
  if live()['local']['hero']=={'x':21,'y':18}:break
  pg.clock.run_for(135)
 assert live()['local']['hero']=={'x':21,'y':18}
 # Actual interact at Keeper, not mere remote book, then explicit opt-in.
 pg.locator('#cmInteract').click();assert start.is_enabled()
 before=live();saved=storage();start.click();q=pg.locator('.crystalTactical');q.wait_for();assert live()==before;saved=storage();assert pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==legacy
 assert q.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');pg.clock.run_for(1000)
 assert q.locator('canvas').evaluate("e=>getComputedStyle(e).position==='relative'&&e.getBoundingClientRect().width<=e.closest('.crystalTactical').getBoundingClientRect().width+1")
 assert live()==before and storage()==saved
 pg.screenshot(path=str(ROOT/'dist'/f'crystal-defense-{w}.png'))
 pg.locator('[data-ct-action=exit]').click();assert q.count()==0 and live()==before and storage()==saved
 def one_tick():
  old=int(q.get_attribute('data-tick'));pg.clock.run_for(135)
  for _ in range(20):
   if int(q.get_attribute('data-tick'))>old or q.get_attribute('data-status')!='playing':return
   pg.clock.run_for(16)
  raise AssertionError('no tick')
 start.click()
 for _ in range(300):
  if q.get_attribute('data-status')!='playing':break
  one_tick()
 assert q.get_attribute('data-status')=='lost'
 assert pg.locator('[data-ct-objective=relay]').get_attribute('data-hp')=='0'
 idle=int(q.get_attribute('data-tick'));assert pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==legacy;assert live()==before and storage()==saved
 pg.locator('[data-ct-action=exit]').click();start.click()
 dist=lambda a,b:abs(a['x']-b['x'])+abs(a['y']-b['y'])
 actions=0
 for i in range(1000):
  if q.get_attribute('data-status')!='playing':break
  state=pg.evaluate("""()=>{const q=document.querySelector('.crystalTactical');return {hero:{x:+q.dataset.heroX,y:+q.dataset.heroY},focus:q.dataset.focus,route:+q.dataset.route,hp:document.querySelector('[data-ct-hero]').textContent,mobs:[...document.querySelectorAll('[data-ct-mob]')].map(b=>({id:b.dataset.ctMob,x:+b.dataset.x,y:+b.dataset.y,target:b.dataset.target})),incoming:[...document.querySelectorAll('[data-ct-incoming]')].map(b=>({id:b.dataset.ctIncoming,x:+b.dataset.x,y:+b.dataset.y,target:b.dataset.target,inTicks:+b.dataset.inTicks})),potion:!document.querySelector('[data-ct-action=potion]').disabled,ability:!document.querySelector('[data-ct-action=ability]').disabled} }""")
  hp,maxhp=map(int,re.search(r'(\d+)/(\d+)',state['hp']).groups())
  targets={'bastion':{'x':24,'y':17},'relay':{'x':34,'y':18}}
  if hp<maxhp*.5 and state['potion']:pg.locator('[data-ct-action=potion]').click();actions+=1
  elif state['ability'] and any(dist(m,state['hero'])<=3 for m in state['mobs']):pg.locator('[data-ct-action=ability]').click();actions+=1
  elif state['mobs']:
   m=min(state['mobs'],key=lambda m:dist(m,targets[m['target']])*2+dist(m,state['hero'])*.5)
   if m['id']!=state['focus']:pg.locator(f'[data-ct-mob="{m["id"]}"]').click();actions+=1
  elif state['incoming']:
   m=min(state['incoming'],key=lambda m:m['inTicks'])
   if dist(m,state['hero'])>2 and not state['route']:pg.locator(f'[data-ct-incoming="{m["id"]}"]').click();actions+=1
  one_tick()
 assert q.get_attribute('data-status')=='won',(q.get_attribute('data-status'),q.inner_text())
 wins=int(q.get_attribute('data-tick'));medalRaw=pg.evaluate('(k)=>localStorage.getItem(k)',albumkey);assert json.loads(medalRaw)=={'v': 3, 'stealth': {'east': 156}, 'caravan': {'ore:return': True}, 'trials': {'crystal-defense': True}};bs=int(pg.locator('[data-ct-objective=bastion]').get_attribute('data-hp'));rs=int(pg.locator('[data-ct-objective=relay]').get_attribute('data-hp'))
 assert bs>0 and rs>0 and live()==before and storage()==saved
 pg.locator('[data-ct-action=exit]').click();assert q.count()==0 and live()==before and storage()==saved
 # Reload with active practice; normal-world save may advance revision only.
 start.click();pg.clock.run_for(1500);pg.reload();assert storage()==saved and pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==medalRaw;pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible');openboard();assert q.count()==0 and live()==before
 assert storage()==saved and pg.evaluate('(k)=>localStorage.getItem(k)',albumkey)==medalRaw
 assert pg.locator('[data-trial-medal="crystal-defense"][data-earned=true]').count()==1
 assert not errs,errs
 print(f'{w}x{h} {locale}: actual region travel and Keeper proximity; idle loss {idle} ticks, tactical win {wins} ticks with HP B{bs} R{rs}, {actions} real UI actions; exact world and storage bytes unchanged after abandon/loss/win; reload original restored; no errors',flush=True)
 b.close()
