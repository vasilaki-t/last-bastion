"""Visible and spoken reason for stun disallowing skill casts; normal cast resumes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 pg.evaluate("()=>{const g=__g();g.nextWaveIn=1e6;g.hero.skills.Q=1;g.syncHero(true);g.mana=g.maxMana();g.w.stun[g.heroId]=10;}")
 q=pg.locator('#skQ');q.wait_for(state='visible')
 pg.wait_for_timeout(300)
 expected='СТАН' if locale=='ru-RU' else 'STUN'
 assert pg.locator('#cdQ').inner_text()==expected,pg.locator('#cdQ').inner_text()
 assert ('Оглушение' if locale=='ru-RU' else 'Stunned') in q.get_attribute('aria-label'),q.get_attribute('aria-label')
 box=q.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 def cast(pointer):
  for ev in ['pointerdown','pointerup']:
   q.dispatch_event(ev,{'pointerId':pointer,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 cast(101);pg.wait_for_timeout(250)
 tip=pg.locator('#tip').inner_text()
 assert ('оглушён' if locale=='ru-RU' else 'stunned') in tip,tip
 assert pg.evaluate("()=>__g().cds.Q")==0
 pg.evaluate("()=>{const g=__g();g.w.stun[g.heroId]=0;}")
 pg.wait_for_function("()=>document.querySelector('#skQ').classList.contains('ready')")
 assert pg.locator('#cdQ').inner_text()==''
 cast(102);pg.wait_for_function("()=>__g().cds.Q>0")
 assert not errs,errs
 print(w,locale,'stun displayed and explained; no cooldown spent; skill usable after recovery',flush=True);b.close()
