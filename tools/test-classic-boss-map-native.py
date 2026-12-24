from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json,math
w=int(sys.argv[1]);h=768 if w==320 else 852;mode=sys.argv[2];build=Path(sys.argv[3]);tag=sys.argv[4];out=build.parent
with sync_playwright() as p:
 args=['--no-sandbox','--no-zygote','--single-process']+(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if mode=='3d' else ['--disable-webgl','--disable-gpu'])
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=args)
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=True,has_touch=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'"+mode+"',q:'mid'}));Math.random=()=>0.425")
 pg.goto(build.resolve().as_uri());pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__g()&&!__g().expedition")
 if mode=='3d':pg.wait_for_function("()=>!!__r3d?.classicAmbience")
 def snap():return pg.evaluate("()=>{let g=__g(),w=g.w,h=g.heroId;return {tick:g.tick,hero:{x:w.x[h],y:w.y[h],r:w.r[h]},farm:g.farm,base:g.c.map.bastion,lanes:g.c.map.gates.map(x=>x.road),route:g.displayedHeroRoute(),focus:g.focusedEnemy(),mode:document.body.dataset.renderer,tip:document.querySelector('#tip')?.innerText}}")
 def openmap():pg.locator('#bigMapBtn').click();pg.wait_for_timeout(180)
 def tap(x,y):
  box=pg.evaluate("()=>{let c=document.querySelector('#mm'),r=c.getBoundingClientRect(),s=__g().c.map.size;return {left:r.left+c.clientLeft,top:r.top+c.clientTop,w:c.clientWidth,h:c.clientHeight,S:c.width,size:s}}")
  pg.touchscreen.tap(box['left']+box['w']*(x/box['size']+.5),box['top']+box['h']*(y/box['size']+.5));return box
 initial=snap();openmap();pg.screenshot(path=str(out/f'{tag}-{w}-{mode}-map-start.png'))
 box=tap(initial['farm']['x'],initial['farm']['y'])
 pg.wait_for_function("()=>{let g=__g();return Math.hypot(g.w.x[g.heroId]-g.farm.x,g.w.y[g.heroId]-g.farm.y)<3}")
 farm=snap();pg.screenshot(path=str(out/f'{tag}-{w}-{mode}-farm.png'))
 # Actual authored tree from core obstacles(map): choose exact blocked center, not nearby invented point.
 obstacle={'x':38.49199498537928,'y':11.407297684345394,'r':1.2612086168490348}
 openmap();tap(obstacle['x'],obstacle['y']);pg.wait_for_timeout(200);route=snap()
 # It must not issue a destination within the actual tree's collision radius.
 for v in route['route']:
  assert math.hypot(v['x']-obstacle['x'],v['y']-obstacle['y'])>=obstacle['r']-.04,(v,obstacle)
 pg.wait_for_timeout(500);openmap();pg.screenshot(path=str(out/f'{tag}-{w}-{mode}-map-route.png'));pg.locator('#bigMapClose').click()
 # Isolated explicit fixture: invoke real Game.startFinal to inspect four actual generated boss markers.
 # No claim of earning/clearing waves.
 bosslist=pg.evaluate("()=>{const g=__g();g.startFinal();return g.finalBossMarkers().map(m=>({...m,x:g.w.x[m.id],y:g.w.y[m.id]}))}")
 assert len(bosslist)==4 and all(v['alive'] for v in bosslist);openmap();pg.wait_for_timeout(250);pg.screenshot(path=str(out/f'{tag}-{w}-{mode}-map-bosses.png'))
 # Display marker near map edge is clamped to 10 internal pixels, same as native renderer.
 box=pg.evaluate("()=>{let c=document.querySelector('#mm'),r=c.getBoundingClientRect();return {left:r.left+c.clientLeft,top:r.top+c.clientTop,w:c.clientWidth,h:c.clientHeight,S:c.width,size:__g().c.map.size}}")
 choices=[]
 for i,boss in enumerate(bosslist if tag=='after' else bosslist[:1]):
  if i:openmap();pg.wait_for_timeout(150)
  # Fresh actual marker positions; waiting bosses stay still, selected one may awaken/move.
  q=pg.evaluate("(id)=>({x:__g().w.x[id],y:__g().w.y[id]})",boss['id'])
  box=pg.evaluate("()=>{let c=document.querySelector('#mm'),r=c.getBoundingClientRect();return {left:r.left+c.clientLeft,top:r.top+c.clientTop,w:c.clientWidth,h:c.clientHeight,S:c.width,size:__g().c.map.size}}")
  if tag=='after':assert box['left']>=0 and box['top']>=0 and box['left']+box['w']<=w and box['top']+box['h']<=h,box
  px=max(10,min(box['S']-10,box['S']*(q['x']/box['size']+.5)));py=max(10,min(box['S']-10,box['S']*(q['y']/box['size']+.5)))
  screen=[box['left']+box['w']*px/box['S'],box['top']+box['h']*py/box['S']]
  if tag=='after':assert 0<=screen[0]<=w and 0<=screen[1]<=h,screen
  pg.touchscreen.tap(*screen);pg.wait_for_timeout(250);chosen=snap();assert chosen['focus']==boss['id'],(chosen,boss)
  choices.append({'number':boss['number'],'id':boss['id'],'focus':chosen['focus'],'screen':screen,'box':box})
 assert not errs,errs
 print(json.dumps(dict(w=w,mode=mode,initial=initial,farm=farm,obstacle=obstacle,route=route,bosses=bosslist,chosen=chosen,choices=choices,box=box,errors=errs,fixture=True),ensure_ascii=False));b.close()
