"""Actual browser write failure: no silent exit or loss; retry preserves progress."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
raw=Path(sys.argv[1]).read_text()
url=Path(sys.argv[2] if len(sys.argv)>2 else 'dist/debug-view.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 # Actual old v2 completed snapshot, now migration of new contract book.
 for w,h,locale,df in ([(1280,800,'en-US',False)] if 'green' in sys.argv[3:] else [(320,568,'ru-RU',True)]):
  c=b.new_context(viewport={'width':w,'height':h},locale=locale,reduced_motion='reduce')
  pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));"+("if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")" if df else ""))
  pg.clock.install();pg.goto(url);pg.locator('#forgottenBtn').click();prefix='df' if df else 'fl';pg.locator('#'+prefix+'World').wait_for(state='visible')
  state=lambda:pg.evaluate('()=>__df()' if df else '()=>__fl()')
  key='lb_forgotten_world_v2' if df else 'lb_forgotten_lands_v1'
  # Save one genuine move, then induce quota failure on relevant storage keys.
  pg.locator('#'+prefix+'World [data-dir="0,1"]').click();pg.clock.run_for(300)
  pg.evaluate("""()=>{window.realSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('lb_forgotten'))throw new DOMException('fixture quota','QuotaExceededError');return window.realSetItem.call(this,k,v)}}""")
  prior=state();stored=pg.evaluate('(key)=>localStorage.getItem(key)',key)
  pg.locator('#'+prefix+'Back').click();assert pg.locator('#'+prefix+'World').is_visible()
  held=state();
  if df:assert held['local']['hero']==prior['local']['hero'] and held['hero']['stats']==prior['hero']['stats']
  else:assert held['hero']==prior['hero'] and held['stats']==prior['stats']
  prior=held;pg.clock.run_for(1000);assert state()==prior
  assert pg.evaluate('(key)=>localStorage.getItem(key)',key)==stored
  pg.screenshot(path=f'/tmp/fl185-{w}-save-error.png')
  pg.evaluate('()=>{Storage.prototype.setItem=window.realSetItem}')
  pg.locator('#'+prefix+'Back').click();pg.locator('#'+prefix+'World').wait_for(state='hidden')
  saved=json.loads(pg.evaluate('(key)=>localStorage.getItem(key)',key))
  if df:assert saved['regions']['deadforest']==prior['local'] and saved['hero']==prior['hero']
  else:assert saved==prior
  pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible')
  reopened=state()
  if df:assert reopened['local']['hero']==prior['local']['hero'] and reopened['hero']['stats']==prior['hero']['stats'] and reopened['local']['tick']>=prior['local']['tick']
  else:assert reopened['hero']==prior['hero'] and reopened['stats']==prior['stats'] and reopened['tick']>=prior['tick']
  assert not errs,errs
  print(w,locale,'quota fail retains exact paused state and retry restores exact progress',flush=True)
  c.close()
 b.close()
