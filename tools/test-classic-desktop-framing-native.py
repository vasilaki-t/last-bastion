from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import json,sys,threading,math
out=Path(__file__).parent;w=int(sys.argv[1]);h=844 if w<500 else 900;asset=Path(sys.argv[2]) if len(sys.argv)>2 else out/'index.html';tag=sys.argv[3] if len(sys.argv)>3 else 'before';out=asset.resolve().parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',q:'mid'}));Math.random=()=>0.425;")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__g()&&!__g().expedition&&!!__r3d")
 def snap():
  return pg.evaluate("""()=>{let g=__g(),r=__r3d,m=g.c.map,w=g.w,h=g.heroId;const obs=[...new Set([...g.obs.values()].flat())];const shops=m.shops.map(s=>({id:s.id,shop:r.project(s.x,s.y),house:r.project(s.x*1.25,s.y*1.25),obs:obs.find(o=>o.x===s.x*1.25&&o.y===s.y*1.25)}));const b=r.project(m.bastion.x,m.bastion.y);return {tick:g.tick,hero:[w.x[h],w.y[h]],camera:r.project(w.x[h],w.y[h]),mode:document.body.dataset.renderer,view:[innerWidth,innerHeight],base:{screen:b,world:r.screenToWorld(b.x,b.y),r:m.bastion.radius},plaza:m.plazaRadius,shops,farm:g.farm,lane:m.gates.map(g=>g.road),fog:[r.scene.fog.near,r.scene.fog.far],calls:r.renderer.info.render.calls}}""")
 pg.wait_for_timeout(600);initial=snap()
 def framing():
  return pg.evaluate("""()=>{const r=__r3d,g=__g(),w=g.w,h=g.heroId;let points=[{x:0,y:0},{x:8,y:6},{x:30,y:18},{x:-15,y:15}];return {span:r.camera.top-r.camera.bottom,zoom:r.zoom,flag:r.project(0,0,14),heroPixels:Math.abs(r.project(w.x[h],w.y[h],2.5).y-r.project(w.x[h],w.y[h],0).y),inverse:Math.max(...points.map(p=>{const q=r.project(p.x,p.y),z=r.screenToWorld(q.x,q.y);return Math.hypot(z.x-p.x,z.y-p.y)}))}}""")
 base=framing();assert base['inverse']<1e-8
 if w>=500:
  assert abs(base['span']-38)<.001 and base['flag']['y']>35 and base['heroPixels']>40,base
  pg.locator('#zin').click();up=framing();assert abs(up['span']-base['span']/1.25)<.001 and up['inverse']<1e-8
  pg.locator('#zout').click();down=framing();assert abs(down['span']-base['span'])<.001 and down['inverse']<1e-8
 else:assert abs(base['span']-34*h/w)<.001
 initial['framing']=base
 pg.screenshot(path=str(out/f'{tag}-{w}-base.png'))
 def tapworld(x,y):
  pg.locator('#bigMapBtn').click();pg.wait_for_timeout(100);q=pg.evaluate("()=>{let c=document.querySelector('#mm'),r=c.getBoundingClientRect(),s=__g().c.map.size;return {l:r.left+c.clientLeft,t:r.top+c.clientTop,w:c.clientWidth,h:c.clientHeight,size:s}}");pg.mouse.click(q['l']+q['w']*(x/q['size']+.5),q['t']+q['h']*(y/q['size']+.5))
 farm=initial['farm'];tapworld(farm['x'],farm['y']);pg.wait_for_function("()=>{let g=__g(),h=g.heroId;return Math.hypot(g.w.x[h]-g.farm.x,g.w.y[h]-g.farm.y)<3}",timeout=25000);pg.wait_for_timeout(400);field=snap();pg.screenshot(path=str(out/f'{tag}-{w}-farm.png'))
 if w>=500:
  pg.locator('#view').click();pg.wait_for_function("()=>document.body.dataset.renderer==='2d'");pg.locator('#view').click();pg.wait_for_function("()=>document.body.dataset.renderer==='3d'&&!!__r3d");assert abs(framing()['span']-38)<.001 and framing()['inverse']<1e-8
 assert not errs,errs
 (out/f'{tag}-{w}.json').write_text(json.dumps({'initial':initial,'field':field,'errors':errs},ensure_ascii=False));b.close()
