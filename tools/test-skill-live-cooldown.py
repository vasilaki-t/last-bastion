"""Combat tooltip reflects the hero's actual cooldown and remaining mana."""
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
 pg.evaluate("()=>{const g=__g();g.nextWaveIn=1e6;g.hero.level=60;g.hero.skills.Q=1;g.hero.talents[5]=1;g.syncHero(true);g.mana=100}")
 quote=pg.evaluate("()=>{const g=__g();return {base:g.ability('Q').cooldown[0],effective:g.ability('Q').cooldown[0]*(1-g.stats.cdr)*.7,mana:g.manaCost('Q')}}")
 expected=str(round(quote['effective'],1))
 q=pg.locator('#skQ');q.wait_for(state='visible');box=q.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 q.dispatch_event('mouseenter')
 title=q.get_attribute('title');assert expected in title,title
 q.dispatch_event('pointerdown',{'pointerId':99,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 pg.wait_for_timeout(500)
 tip=pg.locator('#tip').inner_text();assert expected in tip,tip
 assert ('экипировки и талантов' if locale=='ru-RU' else 'gear and talents') in tip,tip
 assert str(quote['mana'])+'/' in tip,tip
 q.dispatch_event('pointerup',{'pointerId':99,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 assert pg.evaluate("()=>__g().cds.Q")==0
 # Actual cast after tooltip closed matches the quoted value.
 q.dispatch_event('pointerdown',{'pointerId':100,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 q.dispatch_event('pointerup',{'pointerId':100,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 pg.wait_for_function("()=>__g().cds.Q>0")
 cd=pg.evaluate("()=>__g().cds.Q")
 assert quote['effective']-.5<cd<=quote['effective']+1e-6,cd
 assert not errs,errs
 print(w,locale,f'live {expected}s cooldown instead of base {quote["base"]}s; tooltip and actual cast match',flush=True);b.close()
