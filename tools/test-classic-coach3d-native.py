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
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',inv:true,smartSpeed:false}))")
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
  print(tag,snap(),hud(),flush=True);pg.screenshot(path=str(asset.parent/f'{tag}-{w}.png'))
 step(100);pg.wait_for_function('()=>!!__r3d');news('start3d')
 b.close()
