"""Two tabs without Web Locks: observable stale writer never overwrites newer save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
raw=Path(sys.argv[1]).read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 c=b.new_context(viewport={'width':1280,'height':800},locale='en-US',reduced_motion='reduce')
 a=c.new_page();z=c.new_page()
 for pg in (a,z):
  pg.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
  pg.clock.install();pg.goto(Path('dist/debug-view.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 a.locator('#dfWorld [data-dir="0,1"]').click();a.clock.run_for(270);a.locator('#dfBack').click();a.locator('#dfWorld').wait_for(state='hidden')
 newer=a.evaluate("localStorage.getItem('lb_forgotten_world_v2')")
 z.locator('#dfBack').click();assert z.locator('#dfWorld').is_visible()
 held=z.evaluate('()=>__df()');z.clock.run_for(1000);assert z.evaluate('()=>__df()')==held
 assert z.evaluate("localStorage.getItem('lb_forgotten_world_v2')")==newer
 print('PASS fallback two tabs: stale close retained paused scene and newer exact bytes (not atomic CAS claim)')
 b.close()
