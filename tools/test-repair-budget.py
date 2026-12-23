"""Optional fortress reserve contract: third paid repair fails objective, not battle."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(15000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click()
 btn=pg.locator('[data-contract="repairBudget"]')
 if not btn.is_visible():pg.locator('#realmContractChoices').evaluate("(e)=>{const d=e.closest('details');if(d)d.open=true}")
 btn.click();assert btn.get_attribute('aria-pressed')=='true'
 pg.locator('#realmSolo').click();pg.wait_for_function("()=>__g()?.expedition?.contract==='repairBudget'")
 pg.evaluate("()=>{const g=__g();g.gold=100000;g.nextWaveIn=1e6;g.w.hp[g.bastionId]=g.w.maxHp[g.bastionId]*.1;}")
 pg.locator('#realmContractGoal').wait_for(state='visible')
 assert '0/2' in pg.locator('#realmContractGoal').inner_text()
 pg.locator('#plaza button').nth(0).click();pg.locator('#shop').wait_for(state='visible')
 repair=pg.locator('#shop [data-act="bu:repair"]')
 for count in range(1,4):
  repair.click();pg.wait_for_function("n=>__g().expeditionContract().repairs===n",arg=count)
  pg.wait_for_function("n=>document.querySelector('#realmContractGoal').textContent.includes(n+'/2')",arg=count)
 assert pg.evaluate("()=>__g().expeditionContract().failed&&__g().state==='playing'")
 assert ('лимит превышен' if locale=='ru-RU' else 'budget exceeded') in pg.locator('#realmContractGoal').inner_text()
 assert not errs,errs
 print(w,locale,'three real paid repairs; contract fails, expedition continues',flush=True);b.close()
