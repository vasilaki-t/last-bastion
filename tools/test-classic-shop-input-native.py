"""Classic defense only. Trusted touch/keyboard across genuine x4 wave-income DOM refresh; real autosupply/repair and save/resume."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];mode=sys.argv[4];asset=Path(sys.argv[5]).resolve()
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000);pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}))");pg.goto(url)
 pg.locator('#heroes button').first.click();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&!__g().expedition")
 def snap():return pg.evaluate("()=>({wave:__g().wave,gold:__g().gold,gear:__g().autoGear,repair:__g().autoRepair,next:__g().nextWaveIn,items:__g().hero.items,scroll:__g().returnScrolls(),hp:__g().w.hp[__g().bastionId],max:__g().w.maxHp[__g().bastionId],up:__g().bastionLevels.hp})")
 def speed4():
  if pg.locator('#spd').is_visible():pg.locator('#spd').click();pg.locator('#spd').click()
  else:pg.locator('#cfg').click();pg.locator('#sgSpd').click();pg.locator('#sgSpd').click();pg.locator('#setClose').click()
  assert pg.locator('#spd').inner_text()=='×4'
 speed4();pg.locator('#plaza button').nth(1).click();pg.locator('#shop').wait_for(state='visible')
 q=pg.locator('#shop [data-act=autoGearToggle]');q.scroll_into_view_if_needed()
 pg.wait_for_function("()=>__g().nextWaveIn<=2.5&&__g().nextWaveIn>0",timeout=25000)
 q.scroll_into_view_if_needed();before=snap();assert before['gear'] is None
 pg.evaluate("(e)=>window.__pressedShop=e",q.element_handle())
 if mode=='touch':
  r=q.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2;cdp=ctx.new_cdp_session(pg);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
 else:q.focus();assert q.evaluate('(e)=>document.activeElement===e')
 pg.wait_for_function("old=>__g().wave>old.wave&&__g().gold!==old.gold",arg=before,timeout=8000)
 mid=pg.evaluate("()=>({connected:window.__pressedShop.isConnected,focus:document.activeElement?.dataset?.act??document.activeElement?.tagName,wave:__g().wave,gold:__g().gold,gear:__g().autoGear})")
 if mode=='touch':assert mid['connected'] and mid['gear'] is None,mid;cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:assert mid['focus']=='autoGearToggle' and mid['gear'] is None,mid;pg.keyboard.press('Enter')
 pg.wait_for_function("()=>__g().autoGear?.style==='balanced'");pg.wait_for_timeout(250);assert snap()['gear']=={'style':'balanced','reserve':1}
 print(w,mode,'real income',before['gold'],'→',mid['gold'],'native button retained/focus restored, activated once',flush=True)
 pg.locator('#shop [data-act="autoGearReserve:2"]').click();pg.wait_for_function("()=>__g().autoGear?.reserve===2");assert pg.locator('[data-act="autoGearReserve:2"]').get_attribute('aria-pressed')=='true'
 pg.screenshot(path=f'/tmp/classic230-{w}-{mode}-reserve.png');pg.locator('#shop [data-act=close]').click()
 # Real quick enable of autorepair; settings stock purchase uses actual existing preference.
 if pg.locator('#repairQuick').is_visible():pg.locator('#repairQuick').click()
 else:pg.locator('#plaza button').first.click();pg.locator('#shop [data-act=repairToggle]').click();pg.locator('#shop [data-act=close]').click()
 pg.wait_for_function("()=>__g().autoRepair")
 # Classic mode has no expedition stock belt; buy the actual return scroll from Arcane.
 pg.locator('#plaza button').nth(2).click();scroll=pg.locator('#shop [data-act="buy:scroll_return"]');scroll.wait_for(state='visible')
 pg.wait_for_function("()=>{const b=document.querySelector('#shop [data-act=\"buy:scroll_return\"]');return b&&!b.disabled;}",timeout=20000)
 scroll.click();pg.wait_for_function("()=>__g().returnScrolls()>0");assert 'scroll_return' in snap()['items']
 pg.locator('#shop [data-act=close]').click();before_reload=snap()
 # Real run command-log persistence and resume, no direct state editing.
 pg.reload();pg.locator('#resumeGo').click();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&__g().autoRepair===true&&__g().autoGear?.reserve===2",timeout=20000)
 after=snap();assert after['wave']>=before_reload['wave'] and after['gear']==before_reload['gear'] and after['repair'] and after['scroll']==before_reload['scroll'] and 'scroll_return' in after['items']
 assert not errors,errors
 print(w,mode,'PASS classic x4 touch/keyboard, reserve2, autorepair, actual purchased TP scroll, command-log reload',before_reload['wave'],after['wave'],flush=True);b.close()
