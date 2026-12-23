"""Real browser test for stale campaign tab preserving a newer saved branch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500)
 old=ctx.new_page();errs=[];old.on('pageerror',lambda e:errs.append(str(e)));old.set_default_timeout(20000)
 url=Path('docs/index.html').resolve().as_uri()
 old.goto(url)
 old.evaluate("""()=>{localStorage.setItem('lb_tut','1');localStorage.setItem('lb_fifth_strike_v1',JSON.stringify({version:1,guided:true,hero:'warrior',seed:42,stage:0,smith:false,healer:false}))}""")
 old.reload()
 old.locator('#fifthBtn').click()
 old.locator('#fifthPlay').wait_for(state='visible')
 fresh=ctx.new_page();fresh.goto(url)
 new_save=fresh.evaluate("""()=>{const key='lb_fifth_strike_v1',p={version:1,guided:true,hero:'mage',seed:99,stage:0,smith:false,healer:false};localStorage.setItem(key,JSON.stringify(p));return localStorage.getItem(key)}""")
 # The older page still shows its original warrior. Starting it in the old
 # tab must not replace the newer save, and must clearly warn the player.
 old.locator('#fifthPlay').click()
 old.locator('#fifthStorageWarning').wait_for(state='visible')
 warning=old.locator('#fifthStorageWarning').inner_text()
 assert ('вкладке' in warning if locale.startswith('ru') else 'another tab' in warning),warning
 assert old.evaluate("()=>localStorage.getItem('lb_fifth_strike_v1')")==new_save
 assert fresh.evaluate("()=>localStorage.getItem('lb_fifth_strike_v1')")==new_save
 assert old.evaluate('()=>!!__g()') and not errs,errs
 old.reload();old.locator('#fifthBtn').click()
 assert old.locator('#fifthPlay').is_visible()
 assert old.evaluate("()=>JSON.parse(localStorage.getItem('lb_fifth_strike_v1')).hero")=='mage'
 print(w,locale,'stale tab cannot replace updated hero branch; warning visible; reload retains new save',flush=True);b.close()
