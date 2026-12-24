"""Native browser acceptance for quick-buy localization (reconstructed after cloud reset).
Usage: python test-quick-buy-locale-native.py /absolute/exact.html /absolute/repository
Fresh cases are played from a genuinely new profile. Later 9-slot cases use the
existing documented synthetic successor fixtures; no real user data or dev mutations.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,sys,os
HTML=Path(sys.argv[1]).resolve()
ROOT=Path(sys.argv[2]).resolve()
RU='ru-RU'; EN='en-US'
def snap(p):
 return p.evaluate('()=>({gold:__g().gold,items:[...__g().hero.items],stats:{...__g().stats},primary:__g().hero.def.primary})')
def deltas(btn):
 return btn.locator('[data-net-stat],[data-delta]').evaluate_all('els=>els.map(x=>[x.dataset.netStat||x.dataset.delta,Number(x.dataset.netValue||x.dataset.value)])')
def compare(before,after,expected):
 for key,val in expected:
  assert abs(after['stats'][key]-before['stats'][key]-val)<1e-6,(key,val,before,after)
def openShop(p):
 p.locator('#plaza button').nth(1).tap()
 p.locator('#shop').wait_for(state='visible')
def init(p,raw=None):
 p.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}));"+("localStorage.setItem('lb_run_v1',"+json.dumps(raw)+");" if raw else ""))
 p.goto(HTML.as_uri())
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 for hero,lang in [('warrior',RU),('warrior',EN),('mage',RU),('mage',EN)]:
  ctx=b.new_context(viewport={'width':320,'height':568},locale=lang,is_mobile=True,has_touch=True)
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(20000);init(p)
  p.locator('#diff').select_option('normal');p.locator(f'#heroes [data-h="{hero}"]').tap()
  p.wait_for_function("()=>!!__g()&&__g().state==='playing'");openShop(p)
  build=p.locator('#shop [data-act^="buildBuy:"]').first
  assert build.count() and build.is_disabled()
  build_id,cost=build.get_attribute('data-act').split(':')[1:3];assert (build_id,int(cost))==(('garrison_horn',850) if hero=='warrior' else ('frost_orb',700))
  quick=p.locator('#shop [data-act="quick:tunic:150"]:enabled')
  name='Quilted Armor' if lang==EN else 'Стёганка'
  action='Equip immediately' if lang==EN else 'надеть сразу'
  text=quick.inner_text();assert name in text and action in text,text
  assert name in p.locator('#shop [data-act="buy:tunic"]').first.inner_text()
  if lang==EN:assert not re.search('[А-Яа-яЁё]',text),text
  q=deltas(quick);assert {k for k,v in q}=={'armor','hpRegen'},q
  before=snap(p);quick.tap();p.wait_for_function("()=>__g().hero.items.includes('tunic')")
  after=snap(p);assert before['gold']-after['gold']==150
  compare(before,after,q);assert not errors,errors
  print(hero,lang,'fresh: same canonical item, exact paid 150 and real deltas',q,flush=True);ctx.close()
 for hero,ch,size in [('warrior',2,(320,568)),('mage',2,(320,568)),('warrior',5,(844,393)),('mage',5,(844,393))]:
  raw=(ROOT/'tools'/'fixtures'/'successor'/f'{hero}-ch{ch}.json').read_text()
  exp=json.loads((ROOT/'tools'/'fixtures'/'successor'/f'{hero}-ch{ch}-expected.json').read_text())
  replacement=exp['replacement'];item=exp['item']['id'];cost=exp['cost']
  ctx=b.new_context(viewport={'width':size[0],'height':size[1]},locale=EN,is_mobile=True,has_touch=True)
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(20000);init(p,raw)
  p.locator('#resumeGo').tap();p.wait_for_function("()=>!!__g()&&__g().hero.items.length===9")
  if p.locator('#storyOv').is_visible():p.locator('#stSkip').tap()
  if p.locator('#pauseOv').is_visible():p.locator('#pauseOv').tap()
  openShop(p)
  button=p.locator(f'#shop [data-act^="buildBuy:{item}:{cost}:"]')
  text=button.inner_text();assert 'Replaces' in text and 'Net after purchase' in text,text
  if replacement['level']>1:assert 'Paid level 3 does not carry over' in text,text
  if replacement['activeChange']=='lost':assert 'The old active ability will be lost' in text,text
  q=p.locator('#shop [data-act^="quick:"]').first
  if q.count():
   qtext=q.inner_text();assert 'Craft from parts' in qtext and not re.search('[А-Яа-яЁё]',qtext),qtext
  before=snap(p);button.tap()
  p.wait_for_function("p=>__g().hero.items.includes(p.item)&&!__g().hero.items.includes(p.old)",arg={'item':item,'old':replacement['id']})
  after=snap(p);assert before['gold']-after['gold']==cost and len(after['items'])==9 and len(set(before['items'])&set(after['items']))==8
  compare(before,after,exp['delta'].items());assert not errors,errors
  print(hero,'chapter',ch,size,'exact paid successor',replacement['id'],'→',item,cost,flush=True);ctx.close()
 b.close()
