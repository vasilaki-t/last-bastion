"""Real guard purchases and wave deployment advance the optional garrison contract."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(15000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click()
 btn=pg.locator('[data-contract="garrison"]')
 if not btn.is_visible():pg.locator('#realmContractChoices').evaluate("(e)=>{const d=e.closest('details');if(d)d.open=true}")
 btn.click();assert btn.get_attribute('aria-pressed')=='true';pg.locator('#realmSolo').click();pg.wait_for_function("()=>__g()?.expedition?.contract==='garrison'")
 pg.evaluate("()=>{const g=__g();g.gold=100000;g.nextWaveIn=1e6;}")
 goal=pg.locator('#realmContractGoal');goal.wait_for(state='visible')
 assert ('К големам' if locale=='ru-RU' else 'To guards') in goal.inner_text()
 goal.click();pg.locator('#shop').wait_for(state='visible')
 guard=pg.locator('#shop [data-act="guard"]')
 for n in [1,2]:
  guard.click();pg.wait_for_function("n=>__g().guards.size===n",arg=n)
 pg.locator('#shop [data-act="close"]').click()
 pg.wait_for_function("()=>document.querySelector('#realmContractGoal').textContent.includes('2/2')")
 # Advance only the preparation timer; actual first wave starts in game.
 pg.evaluate("()=>__g().nextWaveIn=.05")
 pg.wait_for_function("()=>__g().expeditionContract().garrison.waves.length===1")
 assert '1/2' in goal.inner_text()
 assert ('Жди волну' if locale=='ru-RU' else 'Await wave') in goal.inner_text()
 pg.evaluate("()=>{const g=__g();const id=[...g.guards.keys()][1];g.w.hp[id]=g.w.maxHp[id]*0.25;g.nextWaveIn=1e6;}")
 pg.wait_for_function("()=>document.querySelector('#realmContractGoal').textContent.includes("+repr('Защити големов' if locale=='ru-RU' else 'Protect guards')+")")
 assert '25%' in goal.inner_text()
 gold=pg.evaluate("()=>__g().gold")
 goal.click();pg.locator('#shop').wait_for(state='visible')
 assert ('Пост 2: 25%' if locale=='ru-RU' else 'Post 2: 25%') in guard.inner_text()
 assert pg.evaluate("()=>__g().gold")==gold
 guard.click();pg.wait_for_function("()=>__g().guards.size===3")
 pg.locator('#shop [data-act="close"]').click()
 pg.wait_for_function("()=>document.querySelector('#realmContractGoal').textContent.includes("+repr('Жди волну' if locale=='ru-RU' else 'Await wave')+")")

 # The ninth wave leaves one opportunity with one credit, not yet failed.
 pg.evaluate("()=>{const g=__g();g.wave=9;g.nextWaveIn=1e6}")
 pg.wait_for_function("()=>document.querySelector('#realmContractGoal').textContent.includes(" + repr('последний шанс' if locale=='ru-RU' else 'last chance') + ")")
 pg.evaluate("()=>{const g=__g();g.wave=10}")
 pg.wait_for_function("()=>__g().expeditionContract().failed&&document.querySelector('#realmContractGoal').classList.contains('failed')")
 assert pg.evaluate("()=>__g().state")=='playing'

 assert not errs,errs
 print(w,locale,'two paid guards; actual started wave credits garrison',flush=True);b.close()
