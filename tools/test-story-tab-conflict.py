"""Real rendered UI: idle tabs sync, active ones protect newer saved branches."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500)
 url='http://bastion-test.local/'
 ctx.route('**/*',lambda r:r.fulfill(path=str(Path('docs/index.html').resolve()),content_type='text/html') if r.request.url==url else r.abort())
 old=ctx.new_page();errs=[];old.on('pageerror',lambda e:errs.append(str(e)));old.set_default_timeout(20000)
 old.goto(url)
 old.evaluate("""()=>{localStorage.setItem('lb_tut','1');localStorage.setItem('lb_fifth_strike_v1',JSON.stringify({version:1,guided:true,hero:'warrior',seed:42,stage:0,smith:false,healer:false}))}""")
 old.reload();old.locator('#fifthBtn').click();old.locator('#fifthPlay').wait_for(state='visible')
 fresh=ctx.new_page();fresh.goto(url)
 def write(hero,seed):
  return fresh.evaluate("""([hero,seed])=>{const key='lb_fifth_strike_v1',p={version:1,guided:true,hero,seed,stage:0,smith:false,healer:false};localStorage.setItem(key,JSON.stringify(p));return localStorage.getItem(key)}""",[hero,seed])
 # Idle menu adopts new current hero and guard version. Starting that
 # campaign should not falsely warn or overwrite it with the old warrior.
 write('mage',99)
 old.wait_for_function("()=>document.querySelector('#fifthHeroCampaignPick').value==='mage'")
 old.locator('#fifthPlay').click();old.wait_for_function("()=>!!__g()&&__g().heroClassOf(0)==='mage'")
 assert old.locator('#fifthStorageWarning').is_hidden()
 new_save=write('warrior',101)
 # Active battle still has the original mage. A synthetic guard disposal
 # speeds up the UI test; the actual rescue movement and save path execute.
 old.evaluate("()=>{const g=__g();g.damage(g.storyIntroWait.id,100000,g.heroId)}")
 old.locator('#fifthGoSmith').wait_for(state='visible');old.locator('#fifthGoSmith').click()
 old.locator('#fifthStorageWarning').wait_for(state='visible')
 warning=old.locator('#fifthStorageWarning').inner_text()
 assert ('вкладке' in warning if locale.startswith('ru') else 'another tab' in warning),warning
 assert old.evaluate("()=>localStorage.getItem('lb_fifth_strike_v1')")==new_save
 # Leaving the battle must not silently replace the unsaved rescue in memory.
 old.locator('#fifthExit').click();old.locator('#fifthOv').wait_for(state='visible')
 assert ('вкладка' in old.locator('#fifthStatus').inner_text() if locale.startswith('ru') else 'Another tab' in old.locator('#fifthStatus').inner_text())
 old.reload();old.locator('#fifthBtn').click()
 assert old.locator('#fifthHeroCampaignPick').input_value()=='warrior'
 # Normal entry rescue, reward and stage transition remain durable.
 old.locator('#fifthPlay').click();old.wait_for_function("()=>!!__g()&&!!__g().storyIntroWait")
 old.evaluate("()=>{const g=__g();g.damage(g.storyIntroWait.id,100000,g.heroId)}")
 old.locator('#fifthGoSmith').wait_for(state='visible');old.locator('#fifthGoSmith').click()
 old.wait_for_function("()=>JSON.parse(localStorage.getItem('lb_fifth_strike_v1')).openingSaved===true")
 old.locator('#fifthEvac').click();old.locator('#fifthOv').wait_for(state='visible')
 old.wait_for_function("()=>JSON.parse(localStorage.getItem('lb_fifth_strike_v1')).stage===1")
 old.locator('[data-reward="boots"]').click();old.locator('#fifthPlay').click()
 old.wait_for_function("()=>!!__g()&&__g().hero.items.includes('boots')")
 old.reload();old.locator('#fifthBtn').click();old.locator('#fifthPlay').click()
 old.wait_for_function("()=>!!__g()&&__g().hero.items.filter(x=>x==='boots').length===1")
 assert old.evaluate("()=>JSON.parse(localStorage.getItem('lb_fifth_strike_v1')).stage") == 1
 assert not errs,errs
 print(w,locale,'idle sync, active conflict protects save, unsaved rescue retained, stage/reward/reload durable',flush=True);b.close()
