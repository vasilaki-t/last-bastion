"""A live lane button may change while held at high speed; never attack a different foe."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 ids=pg.evaluate("()=>{const g=__g();g.nextWaveIn=1e6;const h=g.spawnEnemyAt('hound',35,20),c=g.spawnEnemyAt('catapult',35,21);g.w.gate[h]=g.w.gate[c]=0;g.refreshGrid();return {h,c}}")
 pg.locator('#cTimer').click();pg.locator('#lanePanel').wait_for(state='visible')
 button=pg.locator('#laneRows [data-lane="0"]');button.wait_for(state='visible');oldtext=button.inner_text()
 assert ('Катапульт' in oldtext or 'Catapult' in oldtext),oldtext
 # A real pointerdown on the named target followed by a controlled deletion
 # of that enemy. The panel refreshes to the next foe before the click.
 button.dispatch_event('pointerdown',{'pointerType':'touch' if w<500 else 'mouse','pointerId':111,'isPrimary':True,'bubbles':True})
 pg.evaluate("c=>__g().w.remove(c)",ids['c'])
 pg.wait_for_function("old=>document.querySelector('#laneRows [data-lane=\"0\"]').textContent!==old",arg=oldtext)
 assert button.get_attribute('data-lane-action')=='attack'
 button.dispatch_event('click',{'detail':1,'bubbles':True})
 assert pg.locator('#lanePanel').is_visible(),'stale click closed map and attacked different enemy'
 assert pg.evaluate('()=>__g().focusedEnemy()')<0
 # A fresh intentional click on the newly displayed enemy works normally.
 button.click();pg.wait_for_function("h=>__g().focusedEnemy()===h",arg=ids['h'])
 assert pg.locator('#lanePanel').is_hidden() and not errs,errs
 print(w,locale,'stale lane press canceled after foe dies; fresh click targets the new named foe',flush=True);b.close()
