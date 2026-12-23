"""Actual drawn purple secondary zone matches the real cast landing effect."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];hero=sys.argv[4];key='E' if hero=='berserk' else 'R'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));
 window.__impactArcs=[];const arc=CanvasRenderingContext2D.prototype.arc;CanvasRenderingContext2D.prototype.arc=function(...args){if(this.strokeStyle==='#d5a9ff')window.__impactArcs.push(args.slice(0,3));return arc.apply(this,args)};""")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option(hero);pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 pg.evaluate("key=>{const g=__g();g.nextWaveIn=1e6;g.hero.skills[key]=1;g.syncHero(true);g.mana=g.maxMana();}",key)
 q=pg.locator('#sk'+key);q.wait_for(state='visible');box=q.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(w*.8,h*.28,steps=5);pg.wait_for_timeout(250)
 arcs=pg.evaluate("()=>window.__impactArcs");assert arcs,'landing area not drawn'
 last=arcs[-1];pg.mouse.up()
 pg.wait_for_function("()=>__g().debugShapes().delayed.length>0")
 actual=pg.evaluate("()=>__g().debugShapes().delayed[0]")
 assert abs(last[0]-actual['x'])<.2 and abs(last[1]-actual['y'])<.2 and abs(last[2]-actual['radius'])<.01,(last,actual)
 assert not errs,errs
 print(w,locale,hero,'landing preview matches actual delayed area',last,flush=True);b.close()
