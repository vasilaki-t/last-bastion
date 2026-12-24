"""Native browser: own backup refresh succeeds, primary quota failure retains exact scene and retry lease."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,sys
fixture=json.loads(Path(sys.argv[1]).read_text())
fixture['hero']={'x':23,'y':18}
raw=json.dumps(fixture,ensure_ascii=False,separators=(',',':'))
url=Path(sys.argv[2]).resolve().as_uri()
key='lb_forgotten_world_v2'
with sync_playwright() as p:
 for w,h,locale in [(320,568,'ru-RU'),(1280,800,'en-US')]:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  pg=b.new_page(viewport={'width':w,'height':h},locale=locale,reduced_motion='reduce');errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(raw)+")")
  pg.clock.install();pg.goto(url)
  click=lambda sel:pg.evaluate("(s)=>document.querySelector(s).click()",sel)
  click('#forgottenBtn');pg.clock.run_for(250);click('#flWorld [data-panel=regions]');click('#flWorld [data-act=foresttravel]');pg.clock.run_for(250);assert pg.locator('#dfWorld').is_visible()
  state=lambda:pg.evaluate('()=>__df()')
  get=lambda k:pg.evaluate('(k)=>localStorage.getItem(k)',k)
  oldV1=get('lb_forgotten_lands_v1');oldBackup=get('lb_forgotten_lands_v1_backup')
  # Generate at least one real autosave after entry so primary != backup.
  pg.clock.run_for(4000);assert get(key)!=get(key+'_backup')
  before=get(key);prior=state()
  pg.evaluate("""()=>{window.realSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='lb_forgotten_world_v2')throw new DOMException('fixture primary quota','QuotaExceededError');return window.realSetItem.call(this,k,v)}}""")
  click('#dfBack');assert pg.locator('#dfWorld').is_visible()
  held=state();pg.clock.run_for(1000);assert state()==held
  assert get(key)==before and get(key+'_backup')==before
  pg.evaluate('()=>{Storage.prototype.setItem=window.realSetItem}')
  click('#dfBack');pg.clock.run_for(100);assert not pg.locator('#dfWorld').is_visible()
  saved=json.loads(get(key));assert saved['hero']==held['hero'] and saved['regions']['deadforest']==held['local']
  assert saved['revision']==json.loads(before)['revision']+1
  assert get('lb_forgotten_lands_v1')==oldV1 and get('lb_forgotten_lands_v1_backup')==oldBackup
  click('#forgottenBtn');pg.clock.run_for(100);assert pg.locator('#dfWorld').is_visible()
  resumed=state();assert resumed['local']['hero']==held['local']['hero'] and resumed['hero']['stats']==held['hero']['stats']
  assert not errs,errs
  print(w,locale,'PASS primary-only quota, backup refresh, retained state, retry and reload exact revision',flush=True);b.close()
