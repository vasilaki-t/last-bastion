"""Inventory touch gestures use only the item originally pressed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=True).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(25000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,inv:true}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.expedition&&__g().inPlaza()")
 # Controlled starting gold; purchases, pack move and subsequent item use
 # all execute through the actual engine command path.
 pg.evaluate("()=>{const g=__g();g.gold=1500;g.push({t:'buy',item:'boots',plaza:true});g.push({t:'buy',item:'potion_health',plaza:true});g.push({t:'buy',item:'potion_health',plaza:true})}")
 pg.wait_for_function("()=>__g().hero.items[0]==='boots'&&__g().hero.items[1]==='potion_health'&&__g().hero.stacks.potion_health===2")
 slot=pg.locator('#inv .slot[data-i="0"]');slot.wait_for(state='visible')
 pg.evaluate("""()=>{const s=document.querySelector('#inv .slot[data-i="0"]');s.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20,bubbles:true}));__g().push({t:'toBackpack',slot:0});}""")
 pg.wait_for_function("()=>__g().hero.items[0]==='potion_health'")
 pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:111,clientX:20,clientY:20}))")
 pg.wait_for_timeout(200);assert pg.evaluate("()=>__g().hero.stacks.potion_health")==2
 pg.evaluate("""()=>{const s=document.querySelector('#inv .slot[data-i="0"]');s.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:112,clientX:20,clientY:20,bubbles:true}));window.dispatchEvent(new PointerEvent('pointermove',{pointerType:'touch',isPrimary:true,pointerId:112,clientX:60,clientY:20}));window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:112,clientX:60,clientY:20}));}""")
 pg.wait_for_timeout(200);assert pg.evaluate("()=>__g().hero.stacks.potion_health")==2
 # Long press still opens the card, never applies the potion.
 pg.evaluate("""()=>document.querySelector('#inv .slot[data-i="0"]').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:113,clientX:20,clientY:20,bubbles:true}))""")
 pg.locator('#itemCard').wait_for(state='visible')
 pg.evaluate("()=>window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',isPrimary:true,pointerId:113,clientX:20,clientY:20}))")
 assert pg.evaluate("()=>__g().hero.stacks.potion_health")==2
 # Normal touch remains a genuine one-charge action.
 slot.tap();pg.wait_for_function("()=>__g().hero.stacks.potion_health===1")
 assert not errs,errs
 print(w,locale,'stale slot and gesture consume nothing; long press inspects; trusted touch consumes one charge',flush=True);b.close()
