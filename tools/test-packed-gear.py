"""Rendered expedition planner distinguishes owned backpack items from missing ones."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('archer');pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 item=pg.evaluate("()=>{const g=__g(),id=g.expeditionGearSlots()[0].path[0].id;g.gold=2000;g.push({t:'buy',item:id,plaza:true});return id}")
 pg.wait_for_function("id=>__g().hero.items.includes(id)",arg=item)
 pg.evaluate("id=>{const g=__g();g.push({t:'toBackpack',slot:g.hero.items.indexOf(id)})}",item)
 pg.wait_for_function("id=>__g().hero.backpack.includes(id)",arg=item)
 pg.locator('#plaza button').nth(1).click();pg.locator('#shop').wait_for(state='visible')
 tile=pg.locator('.raidGearSlots [data-packed="true"]');assert tile.count()==1, "packed slot is shown as empty"
 assert tile.count()==1 and tile.locator('small').inner_text().startswith('↥1')
 offer=pg.locator('#shop [data-act^="equipPacked:'+item+':"]')
 assert offer.is_enabled()
 money=pg.evaluate('()=>__g().gold')
 offer.click();pg.wait_for_function("id=>__g().hero.items.includes(id)&&!__g().hero.backpack.includes(id)",arg=item)
 assert pg.evaluate('()=>__g().gold')==money
 assert pg.locator('.raidGearSlots [data-packed="true"]').count()==0
 # No available equipped slot: clearly show blocked move, without spending.
 pg.evaluate("id=>{const g=__g();g.hero.backpack=[id];g.hero.items=Array(9).fill('iron_helm');g.syncHero(false)}",item)
 offer.wait_for(state='visible');assert offer.is_disabled()
 assert pg.evaluate('()=>__g().hero.items.length===9&&__g().gold')==money
 assert not errs,errs
 print(w,locale,'actual bought/packed planned item shown, free re-equip, full inventory guarded',item,flush=True);b.close()
