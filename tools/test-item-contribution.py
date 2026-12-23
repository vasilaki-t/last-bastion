"""Rendered current stat loss equals actual engine unequip for a strength item."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,inv:true}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('warrior');pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 pg.evaluate("()=>{const g=__g();g.gold=10000;g.push({t:'buy',item:'giant_belt',plaza:true})}")
 pg.wait_for_function("()=>__g().hero.items.includes('giant_belt')")
 slot=pg.locator('#inv .slot[data-i="0"]');slot.wait_for(state='visible');gold=pg.evaluate('()=>__g().gold')
 if w<500:
  pg.evaluate("""()=>document.querySelector('#inv .slot[data-i="0"]').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20,bubbles:true}))""")
  pg.locator('#itemCard').wait_for(state='visible')
  pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20}))")
 else:slot.click(button='right')
 card=pg.locator('#itemCard');card.wait_for(state='visible')
 values=card.locator('[data-equipped-stat]').evaluate_all('(nodes)=>Object.fromEntries(nodes.map(n=>[n.dataset.equippedStat,Number(n.dataset.equippedValue)]))')
 assert values['str']==-14 and values['hp']<0 and values['damage']<0,values
 box=card.bounding_box();assert box['x']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,box
 before=pg.evaluate('()=>({...__g().stats})')
 pg.evaluate("()=>{const g=__g();g.push({t:'toBackpack',slot:0})}");pg.wait_for_function("()=>__g().hero.backpack.includes('giant_belt')")
 after=pg.evaluate('()=>({...__g().stats})')
 for key,value in values.items():assert abs(after[key]-before[key]-value)<1e-7,(key,value,before[key],after[key])
 assert pg.evaluate('()=>__g().gold')==gold and not errs,errs
 print(w,locale,'actual equipped loss equals real move to backpack',values,flush=True);b.close()
