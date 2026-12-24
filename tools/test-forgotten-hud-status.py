"""Actual native five-region pause glyph/HP HUD checks; natural Marsh save read once."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];motion=sys.argv[4];raw=Path(sys.argv[5]).read_text();html=Path(sys.argv[6] if len(sys.argv)>6 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='marsh' and seed['regions']['marsh']['completed'] and seed['hero']['unlockedSlots']==3
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion=motion).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
 def s(r):return pg.evaluate('()=>__'+r+'()')
 def local(r):return s(r) if r=='fl' else s(r)['local']
 def hero(r):return s(r) if r=='fl' else s(r)['hero']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,name):pg.locator('#'+r+'World [data-act="'+name+'"]').click()
 def go(r,name,to):
  nav(r,'regions');act(r,'foresthome' if r=='fl' else 'home')
  home={'x':9,'y':31} if r=='frost' else {'x':23,'y':18}
  for _ in range(110):
   if local(r)['hero']==home:break
   pg.clock.run_for(1500)
  assert local(r)['hero']==home;nav(r,'regions');act(r,name);pg.locator('#'+to+'World').wait_for(state='visible')
 def css(r):
  return pg.evaluate("""r=>{let root=document.querySelector('#'+r+'World'),btn=root.querySelector('[data-pause-icon]'),track=root.querySelector('[data-health-track]'),fill=root.querySelector('[data-health-fill]'),pseudo=getComputedStyle(btn,'::before'),x=track.getBoundingClientRect(),y=root.getBoundingClientRect();return {pressed:btn.getAttribute('aria-pressed'),label:btn.getAttribute('aria-label'),glyph:btn.textContent,width:pseudo.width,height:pseudo.height,border:pseudo.borderLeftWidth,bg:pseudo.backgroundImage,value:+track.getAttribute('aria-valuenow'),max:+track.getAttribute('aria-valuemax'),role:track.getAttribute('role'),hpLabel:track.getAttribute('aria-label'),fill:parseFloat(fill.style.width),tone:fill.dataset.healthTone,color:getComputedStyle(fill).backgroundColor,trackWidth:x.width,inside:x.left>=y.left&&x.right<=y.right,scroll:root.scrollWidth,client:root.clientWidth}}""",r)
 observed=[]
 def check(r):
  running=css(r);assert running['pressed']=='false' and running['glyph']=='' and running['width']=='12px' and running['height']=='14px' and 'linear-gradient' in running['bg']
  button=pg.locator('#'+r+'Pause');button.click();pg.clock.run_for(250);paused=css(r);st=s(r)
  assert paused['pressed']=='true' and paused['glyph']=='' and paused['border']=='12px' and paused['bg']=='none'
  assert ('Продолжить' if locale.startswith('ru') else 'Resume') in paused['label']
  assert paused['role']=='progressbar' and paused['hpLabel']==('Здоровье героя' if locale.startswith('ru') else 'Hero health')
  hp=hero(r)['hp'];value=max(0,min(paused['max'],hp));ratio=value/paused['max'];tone='healthy' if ratio>.6 else 'warning' if ratio>.3 else 'critical';color={'healthy':'rgb(82, 220, 131)','warning':'rgb(238, 185, 78)','critical':'rgb(239, 104, 94)'}[tone]
  assert abs(paused['value']-value)<1e-6 and abs(paused['fill']-ratio*100)<.001 and paused['tone']==tone and paused['color']==color,(r,paused,hp)
  assert paused['trackWidth']>4 and paused['inside'] and paused['scroll']==paused['client'],(r,paused)
  pg.clock.run_for(1500);assert s(r)==st,(r,'pause advanced state')
  pg.screenshot(path=f'/tmp/hud207-{w}-{r}-pause.png')
  button.click();assert css(r)['pressed']=='false';pg.clock.run_for(300);assert s(r)!=st,(r,'resume did not advance')
  observed.append((r,tone,round(ratio,3)))
  print(w,locale,motion,r,paused['label'],tone,round(ratio,3),'CSS pause/HP PASS',flush=True)
 check('marsh');go('marsh','travel','cm');check('cm');go('cm','travel','df');check('df');go('df','travel','fl');check('fl')
 go('fl','foresttravel','df');go('df','crystaltravel','cm');go('cm','marshtravel','marsh');go('marsh','frosttravel','frost');check('frost')
 assert not errs,errs;print('PASS',w,locale,motion,observed,flush=True);b.close()
