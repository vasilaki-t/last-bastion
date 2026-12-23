"""Inspect real paid item upgrades; desktop right-click never consumes a potion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,inv:true}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 pg.evaluate("()=>{const g=__g();g.gold=10000;for(let i=0;i<3;i++)g.push({t:'buy',item:'bloodthirst',plaza:true});g.push({t:'buy',item:'potion_health',plaza:true})}")
 pg.wait_for_function("()=>__g().hero.itemLevels.bloodthirst===3&&__g().hero.stacks.potion_health===1")
 slot=pg.locator('#inv .slot[data-i="0"]');slot.wait_for(state='visible');gold=pg.evaluate('()=>__g().gold')
 if w<500:
  pg.evaluate("""()=>document.querySelector('#inv .slot[data-i="0"]').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20,bubbles:true}))""")
  pg.locator('#itemCard').wait_for(state='visible')
  pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20}))")
 else:slot.click(button='right')
 card=pg.locator('#itemCard');card.wait_for(state='visible')
 text=card.inner_text()
 assert '+45' in text and '+26%' in text,(text,'level 3 item stats expected')
 assert pg.evaluate('()=>__g().gold')==gold
 if w>=500:
  pg.locator('#inv .slot[data-i="1"]').click(button='right')
  pg.wait_for_timeout(150);assert pg.evaluate('()=>__g().hero.stacks.potion_health')==1
 assert not errs,errs
 print(w,locale,'real lv3 craft + upgrades, card reports 45 damage/26% life steal; inspection costs nothing',flush=True);b.close()
