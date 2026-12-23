from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(25000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,smartSpeed:true}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g()?.expedition")
 def speedclick():
  if pg.locator('#spd').is_visible():pg.locator('#spd').click()
  else:pg.locator('#cfg').click();pg.locator('#sgSpd').click();pg.locator('#setClose').click()
 speedclick();speedclick();pg.wait_for_function("()=>document.querySelector('#spd').textContent==='×4'")
 pg.evaluate("""()=>{const g=__g(),w=g.w,h=g.heroId;g.nextWaveIn=1e8;g.wave=10;g.invulnT=10000;g.dodgeAt=g.tick+400;w.x[h]=20;w.y[h]=22;w.dmg[h]=0;w.range[h]=0;g.heroMoveTo=g.anchor=null;w.setTarget(h,-1);const b=g.spawnEnemyAt('guardian',24,22);w.speed[b]=0;w.dmg[b]=0;w.hp[b]=w.maxHp[b]=1e6;window.dangerBoss=b;for(let i=0;i<30;i++){const e=g.spawnEnemyAt('raider',-30+i%6*2,-30+Math.floor(i/6)*2);w.speed[e]=0;w.dmg[e]=0;}g.refreshGrid();}""")
 pg.wait_for_function("()=>document.querySelector('#dodge').classList.contains('danger')&&document.querySelector('#spd').textContent==='×1'&&__g().raidBossStatus(window.dangerBoss).warnings.length>0")
 text=pg.locator('#dodge').inner_text()
 assert ('Топот' in text and 'Уходи!' in text) if locale=='ru-RU' else ('Stomp' in text and 'Move away!' in text),text
 assert pg.locator('#dodge').is_disabled()
 assert pg.evaluate("()=>{const m=__g().raidBossStatus(window.dangerBoss).warnings[0],match=document.querySelector('#dodge').textContent.match(/\\d+\\.\\d/);return match&&Math.abs(Number(match[0])-m.seconds)<.25}")
 pg.screenshot(path=f'dist/danger-cue-{w}x{h}.png')
 pg.evaluate("()=>{const g=__g(),m=g.raidBossStatus(window.dangerBoss).warnings[0],w=g.w,h=g.heroId;w.x[h]=m.x+m.r+w.r[h]+4;w.y[h]=m.y;g.heroMoveTo=g.anchor=null;w.setTarget(h,-1);g.refreshGrid();}")
 pg.wait_for_function("()=>!document.querySelector('#dodge').classList.contains('danger')")
 assert not errs,errs
 print(w,locale,'real Guardian warning with 30 other enemies; ×4 slowed to ×1, exact countdown, walk instruction during cooldown, cue clears outside',flush=True);b.close()
