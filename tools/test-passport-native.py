from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];html=Path(sys.argv[4]).resolve().as_uri()+('?en' if lang=='en' else '');seedpath=sys.argv[5]
raw=Path(seedpath).read_text() if seedpath!='none' else None
key='lb_forgotten_world_v2';backup=key+'_backup';legacy='lb_forgotten_lands_v1'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);page=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.clock.install()
 page.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));"+("if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")" if raw else ''))
 page.goto(html);page.locator('#forgottenBtn').click();root='#chaosWorld' if raw else '#flWorld';page.locator(root).wait_for(state='visible')
 page.locator(root+' [data-panel=regions]').click()
 def bytes():return page.evaluate("(keys)=>keys.map(k=>localStorage.getItem(k))",[key,backup,legacy,legacy+'_backup'])
 before=bytes();page.locator(root+' [data-act=passport]').click();card=page.locator(root+' [data-expedition-passport]');assert card.count()==1
 assert page.locator(root+' [data-passport-region]').count()==7
 assert '0/7' in card.inner_text();assert '0/7000' in card.inner_text()
 assert page.locator(root+' [data-passport-source]').get_attribute('data-passport-source')=='current'
 if raw and json.loads(raw)['v']==4:
  assert card.get_attribute('data-expedition-passport')=='1';assert page.locator(root+' [data-passport-archive]').count()==1
  assert ('Недавний архив' if lang=='ru' else 'Recent archive') in page.locator(root+' [data-passport-archive]').inner_text()
 else: assert card.get_attribute('data-expedition-passport')=='0' and page.locator(root+' [data-passport-archive]').count()==0
 assert page.locator(root+' [data-passport-medal]').count()==0
 panel=page.locator(root+' [data-expedition-passport]').locator('..');assert panel.evaluate('(e)=>e.scrollWidth===e.clientWidth')
 page.clock.run_for(1500);assert bytes()==before
 page.screenshot(path=f'/tmp/passport-native-{w}-{lang}-{Path(seedpath).stem}.png')
 page.locator(root+' [data-act=passportback]').click();assert page.locator(root+' [data-act=passport]').count()==1 and bytes()==before
 assert not errors,errors;print('NATIVE PASS',w,h,lang,seedpath,'7 rows, read only, current/archive exact')
 b.close()
