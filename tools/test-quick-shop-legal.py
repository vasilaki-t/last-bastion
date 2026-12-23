"""Actual shop offers only legal footwear choices; paid quick purchase still works."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('archer');pg.locator('#realmSolo').click()
 pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
 # Exact real item combination from the audited blocked future purchase.
 pg.evaluate("""()=>{const g=__g();g.hero.items=['pilgrim_boots','frost_orb','tunic','spell_tome','iron_ring','giant_belt','sage_amulet','warden_bracers'];g.gold=884;g.syncHero(false)}""")
 pg.locator('#plaza button').nth(1).click();pg.locator('#shop').wait_for(state='visible')
 wind=pg.locator('#shop [data-act="buy:wind_boots"]')
 assert wind.is_disabled()
 assert wind.locator('.purchaseBlock').count()==1
 assert pg.locator('#shop [data-act^="quick:wind_boots:"],#shop [data-act^="quickRole:wind_boots:"],#shop [data-act^="quickOther:wind_boots:"]').count()==0
 # Another actual quick offer, when affordable, still spends the real quote.
 pg.evaluate('()=>{const g=__g();g.hero.items=["pilgrim_boots"];g.gold=2000;g.syncHero(false)}')
 button=pg.locator('#shop [data-act^="raidGearNext:"]').first
 button.wait_for(state='visible');act=button.get_attribute('data-act');item,cost=act.split(':')[1:];before=pg.evaluate("()=>({gold:__g().gold,items:__g().hero.items.slice(),levels:{...__g().hero.itemLevels}})")
 button.click()
 pg.wait_for_function("p=>__g().gold===p.gold-p.cost&&__g().hero.items.includes(p.item)",arg={'gold':before['gold'],'cost':int(cost),'item':item})
 assert pg.evaluate("()=>__g().hero.items.includes('pilgrim_boots')&&!__g().hero.items.includes('wind_boots')")
 assert not errs,errs
 print(w,locale,'blocked footwear not recommended; real alternative loadout purchase charged exact price',act,flush=True);b.close()
