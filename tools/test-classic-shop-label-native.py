from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import json,sys,threading,math
out=Path(__file__).parent;w=int(sys.argv[1]);h=768 if w==320 else 844;asset=Path(sys.argv[2]) if len(sys.argv)>2 else out/'index.html';tag=sys.argv[3] if len(sys.argv)>3 else 'before';mode=sys.argv[4] if len(sys.argv)>4 else '3d';out=asset.resolve().parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--no-zygote','--single-process']+(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if mode=='3d' else ['--disable-webgl','--disable-gpu']))
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'"+mode+"',q:'mid'}));Math.random=()=>0.425;")
 pg.add_init_script("""window.__labels={};const old=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...a){if(this.canvas.id==='cv'&&['Статы','Кузница','Опыт','Лавка'].includes(t)){const m=this.getTransform(),r=this.canvas.getBoundingClientRect();__labels[t]={x:r.left+(m.a*x+m.c*y+m.e)*r.width/this.canvas.width,y:r.top+(m.b*x+m.d*y+m.f)*r.height/this.canvas.height,world:[x,y],font:this.font};}return old.call(this,t,x,y,...a)}""")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__g()&&!__g().expedition")
 def snap():
  return pg.evaluate("""()=>{let g=__g(),r=__r3d,m=g.c.map,w=g.w,h=g.heroId;return {tick:g.tick,hero:[w.x[h],w.y[h]],mode:document.body.dataset.renderer,view:[innerWidth,innerHeight],plaza:m.plazaRadius,base:m.bastion,shops:m.shops,obstacles:[...new Set([...g.obs.values()].flat())],farm:g.farm,lane:m.gates.map(g=>g.road),calls:r?.renderer.info.render.calls}}""")
 pg.wait_for_timeout(600);initial=snap();pg.screenshot(path=str(out/f'{tag}-{w}-base.png'))
 if mode=='2d':
  for name,id in [('Статы','training'),('Кузница','forge')]:
   labels=pg.evaluate('()=>__labels');p=labels[name];shop=next(s for s in initial['shops'] if s['id']==id);assert math.hypot(p['world'][0]-shop['x'],p['world'][1]-shop['y'])<shop['radius'],p
   print(name,p,flush=True);assert 0<p['x']<w and 0<p['y']<h
   pg.touchscreen.tap(p['x'],p['y']);pg.locator('#shop').wait_for(state='visible');assert name in pg.locator('#shop h3').inner_text(),pg.locator('#shop h3').inner_text()
   pg.screenshot(path=str(out/f'{tag}-{w}-{id}.png'));pg.locator('#shop [data-act=close]').click()
 def tapworld(x,y):
  pg.locator('#bigMapBtn').click();pg.wait_for_timeout(100);q=pg.evaluate("()=>{let c=document.querySelector('#mm'),r=c.getBoundingClientRect(),s=__g().c.map.size;return {l:r.left+c.clientLeft,t:r.top+c.clientTop,w:c.clientWidth,h:c.clientHeight,size:s}}");pg.mouse.click(q['l']+q['w']*(x/q['size']+.5),q['t']+q['h']*(y/q['size']+.5))
 farm=initial['farm'];tapworld(farm['x'],farm['y']);pg.wait_for_function("()=>{let g=__g(),h=g.heroId;return Math.hypot(g.w.x[h]-g.farm.x,g.w.y[h]-g.farm.y)<3}",timeout=25000);pg.wait_for_timeout(400);field=snap();pg.screenshot(path=str(out/f'{tag}-{w}-farm.png'))
 assert not errs,errs
 (out/f'{tag}-{w}.json').write_text(json.dumps({'initial':initial,'field':field,'errors':errs},ensure_ascii=False));b.close()
