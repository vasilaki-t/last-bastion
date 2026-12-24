from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import sys,threading,functools,json,os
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
 assert pg.locator('#spd').inner_text()=='×4';step(300);click('#plaza button:nth-child(3)');click('#shop [data-act="buy:scroll_return"]');step(100);assert snap()['return']==1;click('#shop [data-act=close]')
 if pg.locator('#repairQuick').is_visible():click('#repairQuick')
 else:click('#plaza button:nth-child(1)');click('#shop [data-act=repairToggle]');click('#shop [data-act=close]')
 step(100);assert snap()['autoRepair']['enabled']
 click('#plaza button:nth-child(2)');click('#shop [data-act=autoGearToggle]');step(100);click('#shop [data-act="autoGearReserve:2"]');step(100);click('#shop [data-act=close]')
 assert snap()['gear']['reserve']==2
 click('#farmBtn');drive(lambda:snap()['onFarm'],n=100,ms=100)
 edge=snap();print('first farm radius entry',edge['dist'],edge['pos'],flush=True);assert edge['dist']>5,edge
 # Classic has no Hold toggle; cancel the long farm-center route with a short
 # real keyboard nudge tangential to the outer ring, then release to stop.
 cdp=ctx.new_cdp_session(pg);pt={'x':w*.18,'y':h*.62,'id':1}
 assert pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).id',pt)=='cv'
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+42}]});step(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
 assert snap()['dist']>5 and snap()['onFarm'],snap();print('safe outer farm edge position',w,h,snap(),flush=True)
 drive(lambda:pg.locator('#bastWarning').is_visible() and snap()['onFarm'],n=250)
 if 'paid' in sys.argv[6:]:
  drive(lambda:snap()['review'].get('autoRepairs',0)>0,n=600,ms=1000)
  st=snap();assert st['review']['repairGold']>0 and st['review']['repairHp']>0 and st['autoRepair']['enabled'];print('ACTUAL PAID AUTOREPAIR ON FARM',st,flush=True)
  drive(lambda:pg.locator('#bastWarning').is_visible() and snap()['onFarm'] and pg.locator('#defendTP').is_visible() and pg.locator('#defendTP').is_enabled(),n=140,ms=500)
 warn=snap();print('actual x4 warning',w,h,warn,'warning',pg.locator('#bastWarning').get_attribute('aria-label'),'farm text',pg.locator('#farmStatus').inner_text(),'tp visible',pg.locator('#farmTP').is_visible(),'top tp',pg.locator('#defendTP').is_visible(),flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-warning.png'))
 assert pg.locator('#spd').inner_text()=='×4'
 # Compact inventory mode must offer the direct existing emergency route
 # without closing inventory, and keep the walking fallback visible.
 if patched:
  assert pg.locator('#farmExpand').is_visible() and pg.locator('#inv').is_visible()
  assert pg.locator('#defendTP').is_visible() and pg.locator('#defendTP').is_enabled()
  assert pg.locator('#defendNow').is_visible()
  r=pg.locator('#defendTP').bounding_box();assert r['x']>=0 and r['x']+r['width']<=w+1 and r['y']>=0 and r['y']+r['height']<=h+1,r
  before=snap()
  pg.evaluate('''()=>{window.__tpTrace=[];for(const type of ['pointerdown','pointerup','pointercancel','click','touchstart','touchend'])document.addEventListener(type,e=>{const g=__g(),target=e.target;window.__tpTrace.push({type,target:target.id,closest:target.closest('button')?.id,at:g.tick,pointer:e.pointerId,primary:e.isPrimary,xy:[e.clientX,e.clientY],returnAt:g.returnAt,ready:g.canReturnScroll(),disabled:document.querySelector('#defendTP').disabled,hidden:document.querySelector('#defendTP').hidden,hit:document.querySelector('#defendNow').textContent,heroHp:g.w.hp[g.heroId]});},true);const g=__g(),push=g.push.bind(g);g.push=c=>{window.__tpTrace.push({event:'push',cmd:c,tick:g.tick});return push(c)}}''')
  print('before tap element check',pg.locator('#defendTP').evaluate('(e)=>{const r=e.getBoundingClientRect();return {r:[r.x,r.y,r.width,r.height],hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id,txt:e.textContent}}'),flush=True)
  pg.locator('#defendTP').tap();print('immediate trace',pg.evaluate('__tpTrace'),snap(),flush=True)
  for _ in range(2):
   step(100);print('step trace',pg.evaluate('__tpTrace'),snap(),flush=True)
  print('actual compact TP pressed',snap(),flush=True);assert snap()['channel']>0 and snap()['return']==1,snap();assert pg.evaluate("()=>__tpTrace.filter(x=>x.event==='push'&&x.cmd.t==='returnScroll').length")==1,pg.evaluate('__tpTrace')
  if 'interrupt' in sys.argv[6:]:
   # A real second movement after channel begins must cancel it without spending.
   pt={'x':w*.18,'y':h*.62,'id':1};cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']-42}]});step(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
   stop=snap();assert stop['channel']==0 and stop['return']==1 and stop['onFarm'] and stop['dist']>5,stop;print('ACTUAL MOVEMENT INTERRUPTED CHANNEL, SCROLL RETAINED',stop,flush=True)
   assert not errors,errors;print('PASS movement interruption retained paid scroll and hero remained safely on farm',flush=True);b.close();sys.exit(0)
  # If a natural enemy interrupts, no scroll is consumed; try after a clean interval.
  for attempt in range(5):
   for _ in range(16):
    step(250)
    if snap()['return']==0:break
   if snap()['return']==0:break
   assert snap()['return']==1,'interrupted TP consumed'
   if pg.locator('#defendTP').is_visible() and pg.locator('#defendTP').is_enabled():click('#defendTP')
  after=snap();assert after['return']==0 and not after['onFarm'] and ((after['pos'][0]-after['spawn']['x'])**2+(after['pos'][1]-after['spawn']['y'])**2)**.5<5,after
  print('actual paid scroll consumed only on completed channel, left farm',after,flush=True)
  assert not pg.locator('#defendTP').is_visible()
  pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-returned.png'))
 else:
  assert not pg.locator('#farmTP').is_visible() and not pg.locator('#defendTP').is_visible() and pg.locator('#defendNow').is_visible()
 print('PASS' if patched else 'BASELINE compact direct TP hidden',flush=True)
 assert not errors,errors;b.close()
