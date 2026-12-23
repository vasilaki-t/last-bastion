"""Real mobile/PC map route to the locked camp; no engine mutation."""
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
 def travel(x,y):
  pg.locator('[data-panel="map"]').click();m=pg.locator('#flPanelBody canvas');r=m.bounding_box();z=min(r['width']/48,r['height']/34)
  m.click(position={'x':(r['width']-48*z)/2+(x+.5)*z,'y':(r['height']-34*z)/2+(y+.5)*z})
  for _ in range(35):
   pg.clock.run_for(1000)
   if st()['hero']=={'x':x,'y':y}:break
  assert st()['hero']=={'x':x,'y':y},st()
 travel(12,29)
 assert st()['quest']==0 and 'secretGate' not in st()['claimed'] and 'ruinCamp' not in st()['claimed']
 assert pg.locator('#flInteract').get_attribute('data-object')!='ruinCamp'
 # Attempt to tap the actual locked chest tile rather than calling core from test.
 pg.locator('[data-panel="map"]').click();m=pg.locator('#flPanelBody canvas');r=m.bounding_box();z=min(r['width']/48,r['height']/34)
 m.click(position={'x':(r['width']-48*z)/2+12.5*z,'y':(r['height']-34*z)/2+30.5*z});pg.clock.run_for(3500)
 assert 'ruinCamp' not in st()['claimed'] and 'secretGate' not in st()['claimed']
 if pg.locator('#flPanel').is_visible():pg.locator('#flPanelClose').click()
 pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert 'ruinCamp' not in st()['claimed']
 assert not errs,errs
 print(w,locale,'actual locked camp route/tap cannot grant loot and save reload remains locked',flush=True);b.close()
