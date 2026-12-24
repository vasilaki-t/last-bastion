"""Real classic x4 wave price change under trusted touch: stale quote must not spend; actual Bastion alarm and repair route."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];asset=Path(sys.argv[4]).resolve();ru=lang.startswith('ru')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}))");pg.goto(url)
 pg.locator('#diff').select_option('hell');pg.locator('#heroes button').first.click();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&!__g().expedition")
 pg.locator('#cfg').click();pg.locator('#sgSpd').click();pg.locator('#sgSpd').click();pg.locator('#setClose').click();assert pg.locator('#spd').inner_text()=='×4'
 pg.locator('#plaza button').first.click();pg.locator('#shop').wait_for(state='visible');q=pg.locator('#shop [data-act="bu:repair"]')
 pg.wait_for_function("()=>__g().wave===1&&__g().nextWaveIn<=2.8&&__g().nextWaveIn>0",timeout=60000)
 q.scroll_into_view_if_needed();assert q.is_enabled();quote=int(q.get_attribute('data-price'));before=pg.evaluate("()=>({w:__g().wave,gold:__g().gold,price:__g().bastionPrice('repair'),repairs:__g().repairsThisWave})");assert before['price']==quote;pg.evaluate("(e)=>window.__pressedShop=e",q.element_handle());r=q.bounding_box();cdp=ctx.new_cdp_session(pg);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2,'id':1}]})
 pg.wait_for_function("old=>__g().wave>old&&__g().bastionPrice('repair')!=="+str(quote),arg=before['w'],timeout=10000)
 mid=pg.evaluate("()=>({w:__g().wave,gold:__g().gold,price:__g().bastionPrice('repair'),repairs:__g().repairsThisWave,connected:window.__pressedShop.isConnected})");assert mid['connected'] and mid['price']!=quote and int(q.get_attribute('data-price'))==quote
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 pg.wait_for_function("()=>document.querySelector('#tip').textContent.includes("+repr('Цена изменилась' if ru else 'Price changed')+")")
 assert pg.evaluate("()=>__g().repairsThisWave")==mid['repairs'];pg.wait_for_function("p=>Number(document.querySelector('#shop [data-act=\"bu:repair\"]').dataset.price)===p",arg=mid['price'])
 print('actual stale repair quote',quote,'→',mid['price'],'rejected at wave',mid['w'],flush=True)
 # Actual warning in ordinary play, never mutate Bastion HP or next-wave state.
 pg.locator('#shop [data-act=close]').click()
 if pg.locator('#farmBtn').is_visible():pg.locator('#farmBtn').click()
 pg.locator('#bastWarning').wait_for(state='visible',timeout=90000)
 assert pg.locator('#spd').inner_text()=='×4'
 r=pg.locator('#cBast').bounding_box();assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w+.5 and r['y']+r['height']<=h+.5
 print('actual warning',pg.locator('#bastWarning').get_attribute('aria-label'),pg.evaluate("()=>({wave:__g().wave,hp:__g().w.hp[__g().bastionId],max:__g().w.maxHp[__g().bastionId]})"),flush=True);pg.screenshot(path=f'/tmp/classic230-{w}-warning.png')
 assert not errors,errors;print(w,'PASS stale real quote rejected, actual x4 warning visible and within viewport',flush=True);b.close()
