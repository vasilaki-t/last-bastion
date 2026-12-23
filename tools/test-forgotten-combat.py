"""Actual browser telegraphs/dodge and selected-target approach on valid isolated combat fixtures."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];folder=Path(sys.argv[4])
with sync_playwright() as p:
 for mid in ['king','hidden','wolf0']:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
  raw=(folder/(mid+'-fixture.json')).read_text()
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+")");pg.clock.install()
  pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(180)
  def s():return pg.evaluate('()=>__fl()')
  def mob():return next(m for m in s()['mobs'] if m['id']==mid)
  if mid=='wolf0':
   initial=mob()['hp'];pg.clock.run_for(300);assert mob()['hp']==initial and mob().get('heroCredit') is None
   assert pg.locator('#flAttack').is_enabled();pg.locator('#flAttack').click()
   for _ in range(8):
    pg.clock.run_for(300)
    if mob()['hp']<initial:break
   assert mob()['hp']<initial and s()['hero']!={'x':17,'y':15},s()
   print(w,locale,'actual attack approaches around river before damage',flush=True)
  else:
   for _ in range(4):
    if mob().get('windup'):break
    pg.clock.run_for(135)
   assert mob().get('windup') and pg.locator('#flAlert').inner_text(),s()
   before=s()['hp'];warn=mob()['windup'];pg.screenshot(path=f'/tmp/fl174-{w}-{mid}-warning.png')
   pg.locator('#flDodge').click();assert s()['hero']!=warn['p'],s()
   pg.clock.run_for((warn['left']+1)*135)
   assert s()['hp']==before,s()
   print(w,locale,mid,'actual visible warning and dash avoids strike',flush=True)
  assert not errs,errs;b.close()
