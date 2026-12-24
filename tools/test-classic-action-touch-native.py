from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import sys,threading,functools,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];asset=Path(sys.argv[4]).resolve();patched=sys.argv[5]=='fixed';ru=lang.startswith('ru')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}))")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),100);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}')
 pg.locator('#diff').select_option('hell');pg.locator('#heroes [data-h=archer]').tap();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&!__g().expedition")
 def click(sel):pg.locator(sel).tap();pg.clock.run_for(200)
 def step(ms=1000):pg.clock.run_for(ms)
 def snap():return pg.evaluate("""()=>{const g=__g();return {wave:g.wave,tick:g.tick,gold:g.gold,hp:g.w.hp[g.bastionId],max:g.w.maxHp[g.bastionId],onFarm:g.onFarm(),dist:Math.hypot(g.w.x[g.heroId]-g.farm.x,g.w.y[g.heroId]-g.farm.y),pos:[g.w.x[g.heroId],g.w.y[g.heroId]],spawn:g.c.map.heroSpawn,hold:g.holdPosition,heroHp:g.w.hp[g.heroId],heroAlive:g.w.alive[g.heroId],return:g.returnScrolls(),channel:g.returnAt,canTP:g.canReturnScroll(),autoRepair:g.autoRepairStatus(),gear:g.autoGear,reserve:g.autoGear?g.gearReserve(g.autoGear.reserve):0,review:g.battleReview(),state:g.state}}""")
 def drive(pred,n=180,ms=1000):
  for _ in range(n):
   if pred():return
   step(ms)
  assert pred(),snap()

 if pg.locator('#spd').is_visible():click('#spd');click('#spd')
 else:click('#cfg');click('#sgSpd');click('#sgSpd');click('#setClose')
 assert pg.locator('#spd').inner_text()=='×4'
 print(pg.evaluate("()=>['dodge','repairQuick','manaDraught','returnScroll','skQ','skills','inv','wave'].map(id=>{let e=document.getElementById(id);return [id,e?.outerHTML.slice(0,450),e?.getBoundingClientRect()]})"),flush=True)
 cdp=ctx.new_cdp_session(pg)
 pg.evaluate("""()=>{window.trace=[];for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{window.trace.push({type,target:e.target.closest('button')?.id??e.target.id,primary:e.isPrimary,pointer:e.pointerId,at:__g().tick})},true);const g=__g(),push=g.push.bind(g);g.push=c=>{window.trace.push({event:'push',cmd:c,tick:g.tick});return push(c)}}""")
 def touch(sel,secondary=False):
  box=pg.locator(sel).bounding_box();assert box,sel
  pt={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2,'id':2}
  joy={'x':w*.2,'y':h*.61,'id':1}
  assert pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).closest("button")?.id',pt)==sel[1:],(sel,pt)
  if secondary:
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[joy]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**joy,'x':joy['x']+25}]})
   joy['x']+=25; step(100)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[joy,pt] if secondary else [pt]})
  step(100)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[joy] if secondary else []})
  step(200)
  if secondary:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  step(100)
  tr=pg.evaluate('trace.splice(0)');print(sel,secondary,tr,snap(),'dodgeCD',pg.evaluate('__g().dodgeCooldown'),flush=True);return tr
 tr=touch('#dodge',True)
 if patched:assert sum(x.get('cmd',{}).get('t')=='dodge' for x in tr)==1 and pg.evaluate('__g().dodgeCooldown')>0,tr
 tr=touch('#repairQuick',True)
 if patched:
  assert sum(x.get('cmd',{}).get('t')=='autoRepair' for x in tr)<=1,tr
  action_tick=next(x['at'] for x in tr if x.get('type')=='pointerup' and x.get('target')=='repairQuick')
  assert sum(x.get('cmd',{}).get('t') in ('autoRepair','moveTo') and x.get('tick')==action_tick for x in tr)==1,tr
  drive(lambda:snap()['autoRepair']['enabled'],n=100,ms=100)
  print('actual AutoRepair active',snap(),flush=True)
  drive(lambda:pg.evaluate('__g().canDodge()'),n=100,ms=100)
  tr=touch('#dodge',False);assert sum(x.get('cmd',{}).get('t')=='dodge' for x in tr)==1 and pg.evaluate('__g().dodgeCooldown')>0,tr
 if patched:
  drive(lambda:pg.evaluate('__g().canDodge()'),n=100,ms=100)
  pg.evaluate('trace.splice(0)')
  box=pg.locator('#dodge').bounding_box();pt={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2,'id':3}
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'x':pt['x']+24}]});step(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
  tr=pg.evaluate('trace.splice(0)');assert not any(x.get('cmd',{}).get('t')=='dodge' for x in tr) and pg.evaluate('__g().canDodge()'),tr;print('DRAG cancelled',tr,flush=True)
  pg.locator('#dodge').focus();pg.keyboard.press('Enter');step(100);tr=pg.evaluate('trace.splice(0)');assert sum(x.get('cmd',{}).get('t')=='dodge' for x in tr)==1 and pg.evaluate('__g().dodgeCooldown')>0,tr;print('KEYBOARD Enter exactly one',tr,flush=True)
  drive(lambda:pg.evaluate('__g().canDodge()'),n=100,ms=100);pg.locator('#dodge').click();step(100);tr=pg.evaluate('trace.splice(0)');assert sum(x.get('cmd',{}).get('t')=='dodge' for x in tr)==1 and pg.evaluate('__g().dodgeCooldown')>0,tr;print('MOUSE exactly one',tr,flush=True)
 assert not errors,errors
 print('PASS errors',errors,flush=True)
