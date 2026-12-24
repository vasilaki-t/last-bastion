from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
route=sys.argv[1];w=int(sys.argv[2]);h=int(sys.argv[3]);build=Path(sys.argv[4]);tag=sys.argv[5];out=build.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=True,has_touch=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));Math.random=()=>0.425")
 pg.goto(build.resolve().as_uri());pg.locator('#friendChallengeBtn').click();pg.locator('#challengeHero').select_option('warrior');pg.locator('#challengeDiff').select_option('normal');pg.locator('#challengeRoute').select_option(route);pg.locator('#challengeSeed').fill('123456');pg.locator('#challengeSeed').dispatch_event('change');pg.locator('#challengeStart').click();pg.wait_for_function("()=>!!__g()&&!!__g().expedition")
 pg.locator('#bigMapBtn').click();pg.wait_for_timeout(200);pg.screenshot(path=str(out/f'{tag}-legend-{route}-{w}x{h}.png'))
 a=pg.evaluate("""()=>Object.fromEntries(['#bigMapShade header','#bigMapHint','#bigMapLegend','#mm'].map(id=>{const el=document.querySelector(id),r=el.getBoundingClientRect();return [id,{left:r.left,top:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height}]}))""")
 print(json.dumps(dict(route=route,w=w,h=h,tag=tag,boxes=a,errors=errs)));b.close()
