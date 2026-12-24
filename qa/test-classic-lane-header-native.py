from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import sys,threading,functools,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];asset=Path(sys.argv[4]).resolve();patched=sys.argv[5]=='fixed';ru=lang.startswith('ru')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}))")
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
 click('#bigMapBtn');pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-map.png'))
 print('map',pg.evaluate("()=>['bigMapShade','bigMapTitle','bigMapHint','bigMapActions','bigMapLegend','mm'].map(x=>[x,document.getElementById(x).getBoundingClientRect().toJSON()])"),flush=True)
 click('#bigMapLanes');pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-lanes.png'))
 print('lane geometry',pg.evaluate("()=>['lanePanel','laneClose','laneRows'].map(x=>[x,document.getElementById(x).getBoundingClientRect().toJSON()])"),flush=True)
 cdp=ctx.new_cdp_session(pg)
 def swipe():
  q=pg.locator('.laneCard').bounding_box();pt={'x':q['x']+q['width']*.48,'y':q['y']+q['height']*.80,'id':1};end={**pt,'y':q['y']+q['height']*.18}
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
  for i in range(1,6):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+(end['y']-pt['y'])*i/5}]});step(50)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(250)
 for _ in range(4):swipe()
 print('after native swipe',pg.evaluate("()=>{let p=document.querySelector('.laneCard'),r=document.querySelector('#laneClose').getBoundingClientRect();return {top:p.scrollTop,scrollHeight:p.scrollHeight,clientHeight:p.clientHeight,close:r.toJSON(),hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id}}"),flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-scrolled.png'))
 if patched:
  hit=pg.locator('#laneClose').evaluate("e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id}")
  assert hit=='laneClose',hit
  before=snap()['tick'];click('#laneClose');assert not pg.locator('#lanePanel').is_visible() and pg.locator('#bigMapShade').is_visible() and snap()['tick']>before
  click('#bigMapLanes');assert pg.locator('.laneCard').evaluate('e=>e.scrollTop')==0
  for _ in range(4):swipe()
  btn=pg.locator('#laneRows [data-lane]:enabled').last;btn.scroll_into_view_if_needed()
  r=btn.bounding_box();label=btn.inner_text();idx=btn.get_attribute('data-lane');print('actual bottom enabled lane',idx,label,r,flush=True)
  assert pg.evaluate('(r)=>document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest("[data-lane]")?.dataset.lane',r)==idx
  pg.evaluate("""()=>{window.trace=[];const g=__g(),push=g.push.bind(g);g.push=c=>{window.trace.push({cmd:c,tick:g.tick});return push(c)}}""")
  btn.tap();step(200);tr=pg.evaluate('trace');assert any(t['cmd']['t'] in ('moveTo','attack') for t in tr) and not pg.locator('#bigMapShade').is_visible(),tr
  print('actual selected lane command and live map close',tr,snap(),flush=True)
 assert not errors,errors
 print('PASS errors',errors,flush=True)
 b.close()
