"""Touch targets on the battlefield are pinned at press, not retargeted at release."""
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
 data=pg.evaluate("""()=>{const g=__g(),w=g.w,h=g.heroId;g.nextWaveIn=1e6;const x=w.x[h]+7,y=w.y[h]-5,a=g.spawnEnemyAt('hound',x,y);g.refreshGrid();const sc=Math.min(innerWidth,innerHeight)/40*(Math.min(innerWidth,innerHeight)<600?1.4:1);return {a,x,y,sx:innerWidth/2+7*sc,sy:innerHeight/2-5*sc}}""")
 def down(pointer):
  pg.evaluate("([x,y,id])=>document.querySelector('#cv').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:id,clientX:x,clientY:y,bubbles:true}))",[data['sx'],data['sy'],pointer])
 def up(pointer):
  pg.evaluate("([x,y,id])=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:id,clientX:x,clientY:y}))",[data['sx'],data['sy'],pointer])
 down(111)
 # The foe moved; another occupies exactly the original pressed location.
 alternate=pg.evaluate("({a,x,y})=>{const g=__g();g.w.x[a]+=10;g.refreshGrid();return g.spawnEnemyAt('raider',x,y)}",data)
 up(111);pg.wait_for_function("()=>__g().focusedEnemy()>=0")
 assert pg.evaluate('()=>__g().focusedEnemy()')==data['a'],('retargeted to different foe',alternate)
 # A second touch whose target vanishes before release must not select a
 # recycled entity at the same point (nor issue a ground move).
 pg.evaluate("()=>{const g=__g();g.push({t:'move',dx:0,dy:0});g.nextWaveIn=1e6}")
 pg.wait_for_timeout(80)
 data=pg.evaluate("""(a)=>{const g=__g(),w=g.w,h=g.heroId;const x=w.x[a],y=w.y[a];const sc=Math.min(innerWidth,innerHeight)/40*(Math.min(innerWidth,innerHeight)<600?1.4:1);return {a,x,y,sx:innerWidth/2+(x-w.x[h])*sc,sy:innerHeight/2+(y-w.y[h])*sc}}""",alternate)
 down(112)
 replacement=pg.evaluate("({a,x,y})=>{const g=__g();g.w.remove(a);return g.spawnEnemyAt('hound',x,y)}",data)
 up(112);pg.wait_for_timeout(150)
 assert pg.evaluate('()=>__g().focusedEnemy()')!=replacement
 assert not errs,errs
 print(w,locale,'moving enemy retains touch identity; vanished/recycled target not selected',flush=True);b.close()
