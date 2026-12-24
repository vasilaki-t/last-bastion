from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);build=Path(sys.argv[3]);tag=sys.argv[4];mode=sys.argv[5];base=build.parent
with sync_playwright() as p:
 args=['--no-sandbox','--no-zygote','--single-process']+(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if mode=='3d' else ['--disable-webgl','--disable-gpu'])
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=args)
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'"+mode+"',q:'high'}));Math.random=()=>0.425")
 pg.clock.install();pg.goto(build.resolve().as_uri());pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__g()&&!__g().expedition")
 pg.clock.run_for(300);pg.wait_for_timeout(200)
 if mode=='3d':pg.wait_for_function("()=>!!__r3d?.classicAmbience")
 snap=pg.evaluate("()=>{let g=__g();return {tick:g.tick,hero:{x:g.w.x[g.heroId],y:g.w.y[g.heroId]},base:g.c.map.bastion,plaza:g.c.map.plazaRadius,farm:g.farm,lanes:g.c.map.gates.map(x=>x.road),renderer:!!__r3d}}")
 pg.screenshot(path=str(base/f'classic-{tag}-{mode}-{w}.png'));assert not errs,errs
 print(json.dumps({'tag':tag,'mode':mode,'viewport':[w,h],'snap':snap,'errors':errs}));b.close()
