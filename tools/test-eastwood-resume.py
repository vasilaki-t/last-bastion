"""Load the actual completed QA run produced by the full browser scenario and navigate the enlarged map."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text()
initial=json.loads(raw);assert initial['completed'] and initial['hero']['x']>=47 and 'eastCache' in initial['claimed']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(300)
 def st():return pg.evaluate('()=>__fl()')
 assert st()['completed'] and st()['hero']==initial['hero'] and st()['contracts']==initial['contracts'] and 'eastCache' in st()['claimed']
 pg.locator('[data-panel="map"]').click();m=pg.locator('#flPanelBody canvas');r=m.bounding_box();z=min(r['width']/58,r['height']/34);assert pg.locator('[data-act="eastwood"]').is_enabled()
 pg.screenshot(path=f'/tmp/fl173-{w}-map.png')
 # Near-edge click using actual content box (CSS border must not shift tile).
 dims=m.evaluate("(c)=>{const s=getComputedStyle(c);return {w:c.width,h:c.height,bl:parseFloat(s.borderLeftWidth)||0,br:parseFloat(s.borderRightWidth)||0,bt:parseFloat(s.borderTopWidth)||0,bb:parseFloat(s.borderBottomWidth)||0}}")
 zz=min(dims['w']/58,dims['h']/34)
 px=(dims['w']-58*zz)/2+23.35*zz;py=(dims['h']-34*zz)/2+18.35*zz
 pg.mouse.click(r['x']+dims['bl']+px*(r['width']-dims['bl']-dims['br'])/dims['w'],r['y']+dims['bt']+py*(r['height']-dims['bt']-dims['bb'])/dims['h'])
 for _ in range(60):
  pg.clock.run_for(1600)
  if st()['hero']=={'x':23,'y':18}:break
 assert st()['hero']=={'x':23,'y':18},st()
 pg.locator('[data-panel="map"]').click();pg.locator('[data-act="eastwood"]').click()
 for _ in range(60):
  pg.clock.run_for(1600)
  if st()['hero']=={'x':50,'y':7}:break
 assert st()['hero']=={'x':50,'y':7},st()
 pg.screenshot(path=f'/tmp/fl173-{w}-spring.png')
 pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert st()['hero']=={'x':50,'y':7} and 'eastCache' in st()['claimed'];assert not errs,errs
 print(w,locale,'real completed save replay, projected map return, Eastwood route, exact saved annex position',flush=True);b.close()
