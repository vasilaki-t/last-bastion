from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,re,sys
ROOT=Path(__file__).resolve().parents[1];baseline='--baseline' in sys.argv
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 for hero,chapter,size in  [('warrior',1,(1280,800)),('warrior',2,(320,568)),('mage',5,(1280,800))]:
  raw=(ROOT/'tools'/'fixtures'/'wall-quote'/f'{hero}-ch{chapter}.json').read_text()
  c=b.new_context(viewport={'width':size[0],'height':size[1]},locale='ru-RU',is_mobile=size[0]<500,has_touch=size[0]<500);pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true}));localStorage.setItem('lb_run_v1',"+json.dumps(raw)+");")
  pg.goto((ROOT/'dist'/('baseline.html' if baseline else 'debug-view.html')).as_uri());pg.locator('#resumeGo').click();pg.wait_for_function("()=>!!__g()")
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  if pg.locator('#pauseOv').is_visible():pg.locator('#pauseOv').click()
  pg.locator('#plaza button').nth(0).click();pg.locator('#shop').wait_for(state='visible')
  button=pg.locator('#shop [data-act="bu:hp"]');button.wait_for(state='visible');text=button.inner_text()
  before=pg.evaluate('()=>({gold:__g().gold,max:__g().w.maxHp[__g().bastionId],price:__g().bastionPrice("hp"),auto:__g().autoRepair,add:__g().c.bastion.hp*__g().c.bastion.upgrades.hp})')
  if baseline: assert 'Прочность +20%' in text,text
  else:
   assert 'Прочность +'+str(round(before['add']))+' ОЗ' in text,text
   assert float(re.search(r'\(([\d.,]+)%\)',text)[1].replace(',','.')) == round(100*before['add']/before['max'],2),text
  button.click();pg.wait_for_function('p=>__g().w.maxHp[__g().bastionId]>p',arg=before['max'])
  after=pg.evaluate('()=>({gold:__g().gold,max:__g().w.maxHp[__g().bastionId],auto:__g().autoRepair})')
  assert before['gold']-after['gold']==before['price'] and abs(after['max']-before['max']-before['add'])<1e-6 and before['auto']==after['auto'],(before,after)
  assert not errs,errs;c.close();print(f'{hero} chapter{chapter} {size}: {text!r}; max {before["max"]} → {after["max"]}, actual paid {before["price"]}, auto unchanged',flush=True)
 b.close()
