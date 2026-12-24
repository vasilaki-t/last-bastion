from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json,sys,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(Path('dist').resolve())));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/debug-view.html'
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];ru=lang.startswith('ru')
seed=json.loads(Path(sys.argv[4]).read_text());active=seed['active'] if seed['v']==4 else seed;active['activeRegion']='green';assert not active['regions']['green'].get('periodicRaid');raw=json.dumps(seed)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(html);
 def click(sel):pg.locator(sel).evaluate('(e)=>e.click()')
 def snap():return pg.evaluate('__fl()')
 def nav():click('#flWorld [data-panel=base]')
 def toggle():return pg.locator('[data-act^=periodicraid]')
 def close():click('#flPanelClose')
 def drive(pred,n=120,ms=1350):
  for i in range(n):
   if pred():return
   pg.clock.run_for(ms)
  assert pred(),'timed out'
 def envelope():return pg.evaluate("JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))")
 def world():
  z=envelope();
  if seed['v']==4:assert z['v']==4 and z['cycle']==seed['cycle'] and z['history']==seed['history'];return z['active']
  return z
 click('#forgottenBtn');pg.locator('#flWorld').wait_for(state='visible');assert pg.evaluate("async()=> (await navigator.locks.query()).held.some(l=>l.name==='lb-forgotten-world-exclusive'&&l.mode==='exclusive')");assert snap()['completed'] and 'periodicRaid' not in snap();nav();assert toggle().is_disabled();assert toggle().get_attribute('aria-pressed')=='false';assert pg.locator('#flPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth');click('[data-act=basehome]');drive(lambda:pg.locator('#flPanel').is_visible());assert toggle().is_enabled();assert pg.locator('#flPanel').is_visible();click('[data-act=periodicraid\\:on]');s=snap();due=s['periodicRaid']['dueAt'];print(w,'enabled',s['tick'],due,flush=True);assert due-s['tick']==900 and not s['periodicRaid']['active'];assert toggle().get_attribute('aria-pressed')=='true';assert pg.locator('[data-periodic-raid-status]').get_attribute('data-periodic-raid-status')=='waiting';pg.screenshot(path=f"/tmp/green-raid-ui215/{w}-v{seed['v']}-base.png");pg.clock.fast_forward(15000);assert snap()['tick']==s['tick'] # menu pause
 assert world()['regions']['green']['periodicRaid']['dueAt']==due
 close();click('#flPause');before=snap();pg.clock.fast_forward(18000);assert snap()==before;click('#flPause');
 # Move away from base using real keyboard input; mode toggle disabled away.
 pg.keyboard.down('ArrowDown');pg.clock.run_for(1500);pg.keyboard.up('ArrowDown');assert 5<=snap()['tick']-before['tick']<=13,(snap()['tick'],before['tick']);nav();assert toggle().is_disabled() and toggle().get_attribute('aria-pressed')=='true';close()
 # Persist current actual state and reload. Simulate long time while not playing, without advancing regional ticks.
 click('#flBack');assert world()['regions']['green']['periodicRaid']['dueAt']==due;pg.clock.fast_forward(900000);assert world()['regions']['green']['periodicRaid']['dueAt']==due;pg.reload();click('#forgottenBtn');pg.locator('#flWorld').wait_for(state='visible');assert pg.evaluate("async()=> (await navigator.locks.query()).held.some(l=>l.name==='lb-forgotten-world-exclusive'&&l.mode==='exclusive')");assert snap()['periodicRaid']['dueAt']==due and snap()['tick']<due-300;assert snap()['tick']-before['tick']<=13;print(w,'reload persisted',snap()['tick'],flush=True)
 # Real simulation clock, not a forged dueAt. Advance until warning, countdown shown and manual raid disabled.
 drive(lambda:snap()['tick']>=due-300,n=85,ms=1350);s=snap();assert due-s['tick']<=300 and not s['periodicRaid']['active'];assert pg.locator('#flRaidHome').is_visible();assert ('Нападение через' if ru else 'Raid in') in pg.locator('#flAlert').inner_text();pg.screenshot(path=f"/tmp/green-raid-ui215/{w}-v{seed['v']}-warning.png");nav();assert pg.locator('[data-act=raid]').is_disabled();close();click('#flRaidHome');drive(lambda:abs(snap()['hero']['x']-24)+abs(snap()['hero']['y']-17)<=1,n=50,ms=1350);assert not pg.locator('#flPanel').is_visible();assert not pg.locator('#flRaidHome').count();print(w,'returned by route at',snap()['tick'],snap()['hero'],flush=True)
 # Actual active raid, active mode cannot be changed. Pause via menu and inspect button.
 drive(lambda:snap()['periodicRaid']['active'],n=50,ms=1350);s=snap();assert s['raidActive'];assert len([x for x in s['mobs'] if x['id'].startswith('periodicRaid')])==6;assert ('ДОЗОР АТАКОВАН' if ru else 'PATROL UNDER ATTACK') in pg.locator('#flAlert').inner_text();nav();assert toggle().is_disabled();assert pg.locator('[data-periodic-raid-status]').get_attribute('data-periodic-raid-status')=='active';pg.screenshot(path=f"/tmp/green-raid-ui215/{w}-v{seed['v']}-active.png");close();drive(lambda:not snap()['periodicRaid']['active'],n=120,ms=1350);nav();assert toggle().is_enabled();assert toggle().get_attribute('aria-pressed')=='true';click('[data-act=periodicraid\\:off]');assert 'periodicRaid' not in snap() and toggle().get_attribute('aria-pressed')=='false';assert 'periodicRaid' not in world()['regions']['green'];assert not errs,errs;print(w,lang,'PASS migration/default off, near-only, save/reload/no offline, real 600tick warning, route, six-enemy active, actual finish+disable',flush=True);b.close()
