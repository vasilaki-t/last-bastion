"""Protect the paid repair budget from the field without walking back to the shop."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(15000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click()
 btn=pg.locator('[data-contract="repairBudget"]')
 if not btn.is_visible():pg.locator('#realmContractChoices').evaluate("(e)=>{const d=e.closest('details');if(d)d.open=true}")
 btn.click();pg.locator('#realmSolo').click();pg.wait_for_function("()=>__g()?.expedition?.contract==='repairBudget'")
 pg.evaluate("()=>{const g=__g();g.gold=100000;g.nextWaveIn=1e6;g.w.hp[g.bastionId]=g.w.maxHp[g.bastionId]*.8;}")
 pg.locator('#plaza button').nth(0).click();pg.locator('#shop').wait_for(state='visible')
 repair=pg.locator('#shop [data-act="bu:repair"]');repair.click();pg.wait_for_function("()=>__g().expeditionContract().repairs===1")
 pg.locator('#shop [data-act="repairToggle"]').click();pg.wait_for_function("()=>__g().autoRepair")
 pg.locator('#shop [data-act="close"]').click()
 goal=pg.locator('#realmContractGoal');pg.wait_for_timeout(150)
 assert ('Стоп авто' if locale=='ru-RU' else 'Stop auto') in goal.inner_text(),goal.inner_text()
 # Player is far from shops; stopping does not move or spend any gold.
 pg.evaluate("()=>{const g=__g(),h=g.heroId;g.w.x[h]=g.farm.x;g.w.y[h]=g.farm.y;g.refreshGrid();}")
 assert not pg.evaluate("()=>__g().atShop('bastion',true)")
 gold=pg.evaluate("()=>__g().gold");goal.click();pg.wait_for_function("()=>!__g().autoRepair")
 assert pg.evaluate("()=>__g().gold")==gold and pg.evaluate("()=>!__g().expeditionContract().failed")
 pg.evaluate("()=>{const g=__g();g.w.hp[g.bastionId]=g.w.maxHp[g.bastionId]*.2;}")
 pg.wait_for_timeout(250);assert pg.evaluate("()=>__g().expeditionContract().repairs")==1
 # At the limit, manual repair remains available but warns that the contract will fail.
 pg.evaluate("()=>{const g=__g(),s=g.c.map.heroSpawn;g.w.x[g.heroId]=s.x;g.w.y[g.heroId]=s.y;g.refreshGrid();}")
 pg.locator('#plaza button').nth(0).click();repair.click();pg.wait_for_function("()=>__g().expeditionContract().repairs===2")
 pg.wait_for_function("()=>document.querySelector('#shop [data-act=\"bu:repair\"]').textContent.includes('контракт')||document.querySelector('#shop [data-act=\"bu:repair\"]').textContent.includes('contract')")
 assert not errs,errs
 print(w,locale,'stop auto-repair from farm preserves budget; final manual quote warns',flush=True);b.close()
