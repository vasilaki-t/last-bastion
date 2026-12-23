"""An abandoned skill gesture must not spend mana or trigger a cooldown."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=True).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 pg.evaluate("()=>{const g=__g();g.nextWaveIn=1e6;g.hero.skills.Q=1;g.syncHero(true);g.mana=g.maxMana()}")
 assert pg.evaluate("()=>__g().ability('Q').target")== 'self'
 q=pg.locator('#skQ');q.wait_for(state='visible');box=q.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 def event(ev,pointer,xx=x,yy=y,button=0,kind='touch'):
  q.dispatch_event(ev,{'pointerId':pointer,'pointerType':kind,'isPrimary':True,'button':button,'clientX':xx,'clientY':yy,'bubbles':True})
 def casts(): return pg.evaluate("()=>__g().cds.Q")
 initial=casts()
 event('pointerdown',101);event('pointerleave',101,x,y-100);event('pointerup',101,x,y-100)
 pg.wait_for_timeout(150);assert casts()==initial,'swipe away casts skill instead of cancelling'
 # Implicit capture on mobile may deliver an up outside without leave.
 event('pointerdown',102);event('pointerup',102,x,y-100)
 pg.wait_for_timeout(150);assert casts()==initial,'release outside casts'
 # A mouse secondary click must not spend a skill.
 event('pointerdown',103,button=2,kind='mouse');event('pointerup',103,button=2,kind='mouse')
 pg.wait_for_timeout(150);assert casts()==initial,'right click casts'
 event('pointerdown',104);event('pointerup',104)
 pg.wait_for_function("()=>__g().cds.Q>0")
 assert pg.evaluate("()=>__g().cds.Q")>0
 # A real mouse drag on an aimed skill remains available.
 pg.evaluate("()=>{const g=__g();g.hero.skills.E=1;g.syncHero(true);g.mana=g.maxMana()}")
 e=pg.locator('#skE');e.wait_for(state='visible');er=e.bounding_box();ex=er['x']+er['width']/2;ey=er['y']+er['height']/2
 assert pg.evaluate("()=>__g().ability('E').target")=='direction'
 pg.mouse.move(ex,ey);pg.mouse.down();pg.mouse.move(w*.8,h*.25,steps=5);pg.mouse.up()
 pg.wait_for_function("()=>__g().cds.E>0")
 assert not errs,errs
 print(w,locale,'swipe/outer release/secondary click cancelled; intentional tap casts Q',flush=True);b.close()
