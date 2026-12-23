"""Native Green Lands explorer codex, visiting real map tiles and route-to-known only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))");pg.clock.install()
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(300)
 def st():return pg.evaluate('()=>__fl()')
 assert st()['landmarks']==['green.haven']
 pg.locator('[data-panel="regions"]').click();assert pg.locator('[data-landmark]').count()==1 and pg.locator('[data-landmark="green.haven"]').is_visible()
 assert pg.locator('[data-landmark="green.secret"]').count()==0 and pg.locator('#flPanelBody').inner_text().count('1/10')==1
 pg.locator('#flPanelClose').click()
 pg.locator('[data-panel="map"]').click();m=pg.locator('#flPanelBody canvas');r=m.bounding_box();z=min(r['width']/58,r['height']/34)
 m.click(position={'x':(r['width']-58*z)/2+(11.5)*z,'y':(r['height']-34*z)/2+(19.5)*z})
 for _ in range(30):
  pg.clock.run_for(1000)
  if st()['hero']=={'x':11,'y':19}:break
 assert st()['hero']=={'x':11,'y':19} and 'green.spring' in st()['landmarks'],st()
 assert st()['quest']==0
 pg.locator('[data-panel="regions"]').click();assert pg.locator('[data-landmark="green.spring"]').is_visible()
 pg.locator('[data-landmark="green.spring"]').scroll_into_view_if_needed();pg.screenshot(path=f'/tmp/fl168-{w}-discovery.png')
 pg.locator('[data-landmark="green.haven"] [data-act="landmark:green.haven"]').click()
 for _ in range(30):
  pg.clock.run_for(1000)
  if st()['hero']=={'x':23,'y':18}:break
 assert st()['hero']=={'x':23,'y':18} and st()['quest']==0
 # Main guide is not replaced by location route, and saves retain discovered places.
 pg.locator('#flGuide').click();pg.clock.run_for(2200);assert st()['hero']!={'x':23,'y':18}
 before=st()['landmarks'];pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert st()['landmarks']==before
 pg.locator('[data-panel="regions"]').click();assert pg.locator('[data-landmark="green.spring"]').is_visible()
 assert not errs,errs
 print(w,locale,'real visit, discover, known route, guide preserved, reload, no secret leakage',before,flush=True);b.close()
