"""Pure enemy-targeted skills must not spend mana if no enemy can be hit."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];hero=sys.argv[4]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option(hero);pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 key=pg.evaluate("()=>{const g=__g();g.nextWaveIn=1e6;const a=g.hero.def.abilities.find(a=>a.effects?.length&&a.effects.every(e=>e.type==='mark'||e.type==='chain'));g.hero.skills[a.key]=1;g.syncHero(true);g.mana=g.maxMana();return a.key;}")
 q=pg.locator('#sk'+key);q.wait_for(state='visible');box=q.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 def cast(pointer):
  for ev in ['pointerdown','pointerup']:
   q.dispatch_event(ev,{'pointerId':pointer,'pointerType':'touch','isPrimary':True,'button':0,'clientX':x,'clientY':y})
 cast(101);pg.wait_for_timeout(200)
 assert pg.evaluate("key=>__g().cds[key]",key)==0,'empty target spent cooldown'
 assert pg.evaluate("()=>__g().mana")>=pg.evaluate("()=>__g().maxMana()")-.01
 assert ('Мана сохранена' if locale=='ru-RU' else 'Mana preserved') in pg.locator('#tip').inner_text()
 assert q.evaluate("e=>e.classList.contains('no-target')")
 enemy=pg.evaluate("()=>{const g=__g(),w=g.w,h=g.heroId;const id=g.spawnEnemyAt('raider',w.x[h]+5,w.y[h]-3);w.speed[id]=0;w.dmg[id]=0;w.hp[id]=w.maxHp[id]=1e7;g.refreshGrid();return id;}")
 pg.wait_for_function("key=>document.querySelector('#sk'+key).classList.contains('ready')",arg=key)
 cast(102);pg.wait_for_function("key=>__g().cds[key]>0",arg=key)
 assert pg.evaluate("()=>__g().mana")<pg.evaluate("()=>__g().maxMana()") and not errs,errs
 print(w,locale,hero,key,'empty cast preserved mana; actual enemy cast works',flush=True);b.close()
