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
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}))")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),100);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}')
 pg.locator('#diff').select_option('normal');pg.locator('#heroes [data-h=warrior]').tap();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&!__g().expedition")
 def click(sel):pg.locator(sel).tap();pg.clock.run_for(200)
 def step(ms=1000):pg.clock.run_for(ms)
 def snap():return pg.evaluate("""()=>{const g=__g();return {wave:g.wave,tick:g.tick,gold:g.gold,hp:g.w.hp[g.bastionId],max:g.w.maxHp[g.bastionId],onFarm:g.onFarm(),dist:Math.hypot(g.w.x[g.heroId]-g.farm.x,g.w.y[g.heroId]-g.farm.y),pos:[g.w.x[g.heroId],g.w.y[g.heroId]],spawn:g.c.map.heroSpawn,hold:g.holdPosition,heroHp:g.w.hp[g.heroId],heroAlive:g.w.alive[g.heroId],return:g.returnScrolls(),channel:g.returnAt,canTP:g.canReturnScroll(),autoRepair:g.autoRepairStatus(),gear:g.autoGear,reserve:g.autoGear?g.gearReserve(g.autoGear.reserve):0,review:g.battleReview(),state:g.state}}""")
 def drive(pred,n=180,ms=1000):
  for _ in range(n):
   if pred():return
   step(ms)
  assert pred(),snap()

 def hud():
  return pg.evaluate("""()=>Object.fromEntries(['tut','tip','wave','cTimer','cWave','repairQuick','farmBtn','plaza','heroPanel','inv','skills','goal','storyOv','grow'].map(id=>{let e=document.getElementById(id),r=e?.getBoundingClientRect();return [id,e&&r?[e.hidden,getComputedStyle(e).display,e.innerText?.slice(0,240),[r.x,r.y,r.width,r.height]]:null]}))""")
 def news(tag):
  print(tag,snap(),hud(),flush=True)
  if tag in ('start','moved','learned','wave1','enemy'):
   boxes=pg.evaluate("()=>{let t=document.getElementById('tut').getBoundingClientRect(),d=document.getElementById('dodge').getBoundingClientRect(),k=document.getElementById('skills').getBoundingClientRect();return {heroHit:document.elementFromPoint(innerWidth/2,innerHeight/2)?.id,tut:[t.top,t.bottom],dodge:[d.top,d.bottom],skills:[k.top,k.bottom]}}")
   print('tutorial geometry',tag,boxes,flush=True)
   if patched:assert boxes['heroHit']=='cv' and boxes['tut'][0]>=h/2+10 and boxes['tut'][1]<=boxes['dodge'][0]-1 and boxes['tut'][1]<boxes['skills'][0],boxes
  pg.screenshot(path=str(asset.parent/f'{tag}-{w}.png'))
 step(100);news('start')
 cdp=ctx.new_cdp_session(pg)
 pt={'x':w*.20,'y':h*.72,'id':1}
 assert pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).id',pt)=='cv'
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+45}]});step(700);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
 news('moved');assert pg.locator('#tutLearn').is_visible()
 click('#tutLearn');news('learned');assert pg.locator('#tutStartWave').is_visible()
 click('#tutStartWave');drive(lambda:snap()['wave']>=1,n=100,ms=100)
 drive(lambda:pg.locator('#tutGoEnemy').is_visible(),n=100,ms=250)
 news('wave1');click('#tutGoEnemy')
 for _ in range(40):
  step(500)
  if pg.evaluate('()=>__g().canCast("Q")&&__g().skillTargetRequirement("Q")?.target>=0'):break
 news('enemy')
 # Actual Warrior Q uses nearby area effect; cast as soon as the game says it is ready.
 click('#skQ');step(200);news('cast')
 if pg.locator('#tutGoForge').is_visible():click('#tutGoForge')
 else:click('#plaza button:nth-child(2)')
 drive(lambda:pg.locator('#shop').is_visible(),n=150,ms=100)
 news('forge');print('eligible early purchases',pg.locator('#shop button[data-act^="buy:"]:enabled').count(),pg.locator('#shop button[data-act^="buy:"]:enabled').all_inner_texts()[:6],flush=True)
 first=pg.locator('#shop button[data-act^="buy:"]:enabled').first
 if first.count():
  name=first.get_attribute('data-act');first.tap();step(200);print('buy',name,pg.evaluate('__g().hero.items'),flush=True)
 click('#shop [data-act=close]');news('first-item')
 # Actual 3–5 minutes at normal speed, use visible defense and skill when ready; buy next gear at base with available gold.
 next_check=1200
 while snap()['tick']<(1200 if 'quick' in sys.argv[6:] else 6000) and snap()['state']=='playing':
  st=snap()
  if pg.locator('#defendNow').is_visible() and pg.locator('#defendNow').is_enabled():click('#defendNow')
  if pg.locator('#repairQuick').is_visible() and pg.locator('#repairQuick').is_enabled():click('#repairQuick')
  if pg.evaluate('()=>__g().canCast("Q")') and pg.locator('#skQ').is_visible():click('#skQ')
  if st['tick']>=next_check:
   news('minute'+str(next_check//1200));next_check+=1200
   if not pg.locator('#shop').is_visible() and pg.locator('#plaza button:nth-child(2)').is_visible():
    click('#plaza button:nth-child(2)');q=pg.locator('#shop button[data-act^="buildBuy:"]:enabled').first
    if q.count():q.tap();step(100)
    click('#shop [data-act=close]')
  step(1000)
 news('final');print('progress',pg.evaluate("()=>({items:__g().hero.items,level:__g().hero.level,skills:__g().hero.skills,battle:__g().battleReview()})"),flush=True)
 assert not errors,errors
 b.close()
