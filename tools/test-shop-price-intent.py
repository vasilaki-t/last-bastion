"""Do not silently charge a higher changing upgrade price on a held click."""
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
 pg.evaluate("()=>{const g=__g();g.gold=100000;g.nextWaveIn=1e6;}")
 pg.locator('#plaza button').nth(0).click();pg.locator('#shop').wait_for(state='visible')
 button=pg.locator('#shop [data-act="bu:hp"]');button.wait_for(state='visible');before=button.locator('small').inner_text()
 button.dispatch_event('pointerdown',{'pointerId':88,'pointerType':'touch' if w<500 else 'mouse','isPrimary':True,'bubbles':True})
 assert pg.evaluate("()=>__g().upgradeBastion('hp',true)")
 pg.wait_for_function("old=>document.querySelector('#shop [data-act=\"bu:hp\"] small').textContent!==old",arg=before)
 gold=pg.evaluate("()=>__g().gold");level=pg.evaluate("()=>__g().bastionLevels.hp")
 button.dispatch_event('click',{'detail':1,'bubbles':True});pg.wait_for_timeout(150)
 assert pg.evaluate("()=>__g().gold")==gold,'stale click silently charged new price'
 assert pg.evaluate("()=>__g().bastionLevels.hp")==level
 fresh=pg.evaluate("()=>__g().bastionPrice('hp')");button.click();pg.wait_for_function("p=>__g().gold===p",arg=gold-fresh)
 assert pg.evaluate("()=>__g().bastionLevels.hp")==level+1
 # Repair also has wave-dependent pricing: never charge a stale quote.
 pg.evaluate("()=>{const g=__g();g.wave=1;g.w.hp[g.bastionId]=g.w.maxHp[g.bastionId]*.45;}")
 repair=pg.locator('#shop [data-act="bu:repair"]');repair.wait_for(state='visible');pg.wait_for_timeout(200)
 oldrepair=repair.locator('small').inner_text()
 repair.dispatch_event('pointerdown',{'pointerId':89,'pointerType':'touch' if w<500 else 'mouse','isPrimary':True,'bubbles':True})
 pg.evaluate("()=>__g().wave=5")
 pg.wait_for_function("old=>document.querySelector('#shop [data-act=\"bu:repair\"] small').textContent!==old",arg=oldrepair)
 gold=pg.evaluate("()=>__g().gold");hp=pg.evaluate("()=>__g().w.hp[__g().bastionId]")
 repair.dispatch_event('click',{'detail':1,'bubbles':True});pg.wait_for_timeout(150)
 assert pg.evaluate("()=>__g().gold")==gold
 price=pg.evaluate("()=>__g().bastionPrice('repair')");repair.click();pg.wait_for_function("p=>__g().gold===p",arg=gold-price)
 assert pg.evaluate("()=>__g().w.hp[__g().bastionId]")>hp
 assert not errs,errs
 print(w,locale,'stale priced upgrade cancelled; fresh click spends exact new quote',before,fresh,flush=True);b.close()
