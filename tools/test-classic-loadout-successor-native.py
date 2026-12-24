from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 for hero,chapter,size in [('warrior',2,(320,568)),('mage',2,(1280,800)),('warrior',5,(1280,800)),('mage',5,(320,568))]:
  raw=(ROOT/'tools'/'fixtures'/'successor'/f'{hero}-ch{chapter}.json').read_text();expected=json.loads((ROOT/'tools'/'fixtures'/'successor'/f'{hero}-ch{chapter}-expected.json').read_text());replacement=expected['replacement'];item=expected['item']['id'];cost=expected['cost']
  c=b.new_context(viewport={'width':size[0],'height':size[1]},locale='ru-RU',is_mobile=size[0]<500,has_touch=size[0]<500);pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true}));localStorage.setItem('lb_run_v1',"+json.dumps(raw)+");")
  pg.goto((ROOT/'dist/debug-view.html').as_uri());pg.locator('#resumeGo').click();pg.wait_for_function("()=>!!__g()&&__g().hero.items.length===9")
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  if pg.locator('#pauseOv').is_visible():pg.locator('#pauseOv').click()
  pg.locator('#plaza button').nth(1).click();pg.locator('#shop').wait_for(state='visible')
  button=pg.locator(f'#shop [data-act^="buildBuy:{item}:{cost}:"]');button.wait_for(state='visible');text=button.inner_text();assert 'Заменит' in text and 'Итог после покупки' in text,text
  if replacement['level']>1:assert 'Оплаченный уровень 3 не переносится' in text,text
  if replacement['activeChange']=='lost':assert 'Пропадёт активное умение' in text,text
  before=pg.evaluate('()=>({gold:__g().gold,items:[...__g().hero.items],stats:{...__g().stats}})')
  button.click();pg.wait_for_function("p=>__g().hero.items.includes(p.item)&&!__g().hero.items.includes(p.old)",arg={'item':item,'old':replacement['id']})
  after=pg.evaluate('()=>({gold:__g().gold,items:[...__g().hero.items],stats:{...__g().stats}})')
  assert before['gold']-after['gold']==cost and len(after['items'])==9 and len(set(before['items'])&set(after['items']))==8
  for k,v in expected['delta'].items():assert abs(after['stats'][k]-before['stats'][k]-v)<1e-6,(k,v)
  assert not errs,errs;c.close();print(f'{hero} chapter{chapter} {size}: explicit {replacement["id"]}→{item}, actual price{cost}, nine gear retained; warnings and net stats match',flush=True)
 b.close()
