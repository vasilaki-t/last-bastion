"""A healer shortcut cannot retarget while a player's finger is held down."""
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
 data=pg.evaluate("""()=>{const g=__g(),w=g.w,h=g.heroId;g.nextWaveIn=1e6;const x=w.x[h]+9,y=w.y[h]-8;
 const boss=g.spawnEnemyAt('void_herald',x,y),a=g.spawnEnemyAt('plate',x-1,y),z=g.spawnEnemyAt('plate',x+1,y+1);
 for(const i of [boss,a,z]){w.speed[i]=0;w.dmg[i]=0;} for(const i of [a,z])g.ext[i].aura=2;g.refreshGrid();
 return {boss,s:g.raidHealingStatus(boss).sources.map(s=>s.id)};}""")
 assert len(data['s'])==2,data
 button=pg.locator('#bossSupportGo');button.wait_for(state='visible')
 button.dispatch_event('pointerdown',{'pointerId':121,'pointerType':'touch' if w<500 else 'mouse','isPrimary':True,'bubbles':True})
 pg.evaluate("(id)=>__g().w.remove(id)",data['s'][0])
 pg.wait_for_function("()=>document.querySelector('#bossSupportText').textContent.includes(': 1')")
 button.dispatch_event('click',{'detail':1,'bubbles':True})
 pg.wait_for_timeout(180)
 assert pg.evaluate("()=>__g().focusedEnemy()")!=data['s'][1],'stale support click attacked next healer'
 button.click();pg.wait_for_function("id=>__g().focusedEnemy()===id",arg=data['s'][1])
 assert not errs,errs
 print(w,locale,'stale healer shortcut cancelled; fresh click attacks remaining healer',flush=True);b.close()
