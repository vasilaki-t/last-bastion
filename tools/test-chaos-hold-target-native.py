"""Actual Chaos patrol, stationary Q cycle and real canvas enemy tap; HTTP seed once."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import json,sys,os
ROOT=Path(__file__).resolve().parents[1];w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
raw=json.loads((ROOT/'packages/core/test/fixtures/natural-chaos-complete-v4-old.json').read_text());assert raw['active']['activeRegion']=='chaos'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/debug-view.html';key='lb_forgotten_world_v2'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page()
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000)
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
 pg.goto(url);pg.evaluate('([k,v])=>{localStorage.setItem("lb_tut","1");localStorage.setItem("lb_settings",JSON.stringify({story:false,view:"2d"}));localStorage.setItem(k,v)}',[key,json.dumps(raw)]);pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 st=lambda:pg.evaluate('()=>__chaos()')
 hold=pg.locator('#chaosHold');marker=pg.locator('#chaosMarker')
 focus=lambda:marker.get_attribute('data-hold-target')
 nav=lambda panel:pg.locator('#chaosWorld [data-panel='+panel+']').click()
 act=lambda a:pg.locator('#chaosWorld [data-act="'+a+'"]').click()
 storage=lambda:pg.evaluate('(k)=>[localStorage.getItem(k),localStorage.getItem(k+"_backup")]',key)
 nav('base');act('basego')
 for _ in range(200):
  if pg.locator('[data-act=patrol]').is_visible() and pg.locator('[data-act=patrol]').is_enabled():break
  pg.clock.run_for(135)
 else:raise AssertionError('Refuge not reached')
 act('patrol');pg.locator('#chaosPanelClose').click()
 assert st()['local']['raidActive']
 before=st();saved=storage();initialPos=before['local']['hero'];print('actual raid',initialPos,'tick',before['local']['tick'],flush=True)
 hold.click();assert pg.locator('#chaosAttack').inner_text()==('Цель' if locale.startswith('ru') else 'Target');pg.locator('#chaosAttack').click();first=focus();assert first and hold.get_attribute('aria-pressed')=='true'
 pg.keyboard.press('q');second=focus();assert second and second!=first
 pg.keyboard.press('q');third=focus();assert third and third not in (first,second)
 assert st()==before and storage()==saved
 print('Q cycle',first,second,third,flush=True)
 # Exact world projection, actual canvas tap on right-bank patrol enemy.
 c=pg.locator('#chaosCanvas');pos=c.evaluate('''(c,args)=>{let r=c.getBoundingClientRect(),w=c.width,h=c.height,z=Math.max(14,Math.min(w/12,h/7)*(w>800?.8:1)),sy=z*.73,cols=w/z,rows=h/sy,cl=(v,l,max)=>Math.max(l,Math.min(max,v)),cx=cl(args.hero.x+.5-cols/2,0,Math.max(0,58-cols)),cy=cl(args.hero.y+.5-rows/2,0,Math.max(0,42-rows)),dx=Math.max(0,(w-58*z)/2),dy=Math.max(0,(h-42*sy)/2);return {x:r.left+((args.x+.5-cx)*z+dx)*r.width/w,y:r.top+((args.y+.5-cy)*sy+dy)*r.height/h}}''',{'hero':initialPos,'x':29,'y':20})
 # Exact foot point is guaranteed inside corresponding sprite and canvas.
 pg.mouse.click(pos['x'],pos['y'])
 picked=focus();assert picked and hold.get_attribute('aria-pressed')=='true'
 mob=next(m for m in st()['local']['mobs'] if m['id']==picked)
 assert mob['raid'] and mob['p']=={'x':29,'y':20},(picked,mob['p'])
 assert picked!=first and st()==before and storage()==saved
 pg.screenshot(path=str(ROOT/'dist'/f'chaos-hold-{w}.png'))
 # First real weapon step while selection is active.
 pg.clock.run_for(135)
 for _ in range(20):
  if st()['local']['tick']>before['local']['tick']:break
  pg.clock.run_for(16)
 after=st();assert after['local']['hero']==initialPos and after['local']['tick']==before['local']['tick']+1
 hp0=mob['hp'];hp1=next(m for m in after['local']['mobs'] if m['id']==picked)['hp'];assert hp1<hp0,(hp0,hp1)
 print('tapped',picked,'HP',hp0,'→',hp1,'hero unchanged',initialPos,flush=True)
 # Move by actual key; Hold and selection must clear.
 pg.keyboard.down('ArrowDown')
 for _ in range(20):
  pg.clock.run_for(135)
  if st()['local']['hero']!=initialPos:break
 pg.keyboard.up('ArrowDown')
 assert st()['local']['hero']!=initialPos and hold.get_attribute('aria-pressed')=='false' and focus()=='';assert pg.locator('#chaosAttack').inner_text()==('Атака' if locale.startswith('ru') else 'Attack')
 # No persisted transient state; normal save and reload remain valid.
 pg.locator('#chaosBack').click();saved=storage();assert all('holdTarget' not in (x or '') for x in saved);pg.reload();assert storage()==saved
 pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');assert hold.get_attribute('aria-pressed')=='false' and focus()==''
 assert not errors,errors
 print('PASS',w,h,locale,'real Q cycle, canvas tap, HP loss, stationary position, manual movement clears focus, HTTP reload transient only',flush=True)
 b.close()
