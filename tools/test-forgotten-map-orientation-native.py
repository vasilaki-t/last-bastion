from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys, threading, functools, json, os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
lang=sys.argv[1]; asset=Path(sys.argv[2]).resolve(); patched=sys.argv[3]=='fixed'; region=sys.argv[4];seed=Path(sys.argv[5]).read_text() if len(sys.argv)>5 else None;prefix='fl' if region=='green' else 'chaos'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':393,'height':700},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))"+(";if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(seed)+")" if seed else ''))
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(f'http://127.0.0.1:{srv.server_port}/{asset.name}');pg.locator('#forgottenBtn').tap();pg.locator('#'+prefix+'World').wait_for(state='visible')
 def snap():return pg.evaluate('__'+prefix+'()')
 def click(sel):pg.locator('#'+prefix+sel).tap()
 def state_info():return pg.evaluate('''p=>{const root=document.querySelector('#'+p+'World'),stage=document.querySelector('#'+p+'Stage'),canvas=document.querySelector('#'+p+'Canvas'),mini=document.querySelector('#'+p+'Mini'),controls=document.querySelector('#'+p+'Controls'),panelMap=root.querySelector('.flMap'),pause=document.querySelector('#'+p+'Pause');const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};return {view:[innerWidth,innerHeight],canvas:{...box(canvas),bitmap:[canvas.width,canvas.height]},mini:{...box(mini),bitmap:[mini.width,mini.height]},control:box(controls),stage:box(stage),map:panelMap?{...box(panelMap),bitmap:[panelMap.width,panelMap.height]}:null,pause:pause.getAttribute('aria-pressed'),dpr:devicePixelRatio,controlCss:root.style.getPropertyValue('--'+p+'-controls-bottom')}}''',prefix)
 def photo(name):pg.screenshot(path=str(asset.parent/f'{asset.stem}-{region}-{name}.png'))
 def resize(w,h):
  pg.set_viewport_size({'width':w,'height':h});pg.clock.run_for(450)
 def show(name):
  x=state_info();print(region,name,json.dumps(x),flush=True);photo(name);return x
 def verify(s):
  assert abs(s['canvas']['w']*min(2,s['dpr'])-s['canvas']['bitmap'][0])<=2 and abs(s['canvas']['h']*min(2,s['dpr'])-s['canvas']['bitmap'][1])<=2,s
  assert abs(s['mini']['w']-s['mini']['bitmap'][0])<=3 and abs(s['mini']['h']-s['mini']['bitmap'][1])<=3,s
  assert abs(s['control']['bottom']-s['stage']['bottom'])<=1,s
 def inner(s):return s['view'][1]
 pg.clock.run_for(450);base=show('portrait-active');click('Pause');before=snap();assert state_info()['pause']=='true'
 resize(844,393);rot=show('landscape-paused');assert snap()==before and rot['pause']=='true'
 verify(rot)
 click('World [data-panel=map]');m1=show('landscape-map');before=snap();resize(393,700);m2=show('portrait-map');assert snap()==before and m2['pause']=='true'
 if patched:assert m1['map']['bottom']<=m1['view'][1]-35,m1
 if patched or region=='green':assert abs(m2['map']['w']-m2['map']['bitmap'][0])<=3 and abs(m2['map']['h']-m2['map']['bitmap'][1])<=3,m2
 else:assert abs(m2['map']['w']-m2['map']['bitmap'][0])>3 or abs(m2['map']['h']-m2['map']['bitmap'][1])>3,m2
 click('PanelClose');assert state_info()['pause']=='true';click('Pause');pg.clock.run_for(270);assert state_info()['pause']=='false'
 if patched:
  # A post-rotation map tap must route to the exact visible cell, not old dimensions.
  click('World [data-panel=map]');resize(844,393)
  m=pg.locator('#'+prefix+'PanelBody .flMap');r=m.bounding_box();actual=m.evaluate('(e)=>[e.width,e.height]');mw,mh=(58,34) if region=='green' else (58,42)
  st=snap();pos=st['hero'] if region=='green' else st['local']['hero'];dest={'x':pos['x']+1,'y':pos['y']}
  z=min(actual[0]/mw,actual[1]/mh);px=(actual[0]-mw*z)/2+(dest['x']+.5)*z;py=(actual[1]-mh*z)/2+(dest['y']+.5)*z
  m.tap(position={'x':1+px*(r['width']-2)/actual[0],'y':1+py*(r['height']-2)/actual[1]})
  assert pg.locator('#'+prefix+'Panel').is_hidden()
  for _ in range(15):
   pg.clock.run_for(270);st=snap();at=st['hero'] if region=='green' else st['local']['hero']
   if at==dest:break
  assert at==dest,(at,dest);print('actual resized map selected exact tile',dest,flush=True)
  # OS-style touch cancellation during orientation must stop the old held stick.
  cdp=ctx.new_cdp_session(pg);pad=pg.locator('#'+prefix+'Dpad').bounding_box();pt={'x':pad['x']+pad['width']*.8,'y':pad['y']+pad['height']*.8,'id':1}
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+18}]});pg.clock.run_for(270)
  pg.set_viewport_size({'width':393,'height':700});cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});st=snap();released=st['hero'] if region=='green' else st['local']['hero'];pg.clock.run_for(1350)
  st=snap();at=st['hero'] if region=='green' else st['local']['hero'];assert at==released,(at,released)
  print('actual orientation touchCancel no stuck movement',at,flush=True)
 print('PASS' if patched or region=='green' else 'BASELINE stale regional map bitmap reproduced',region,flush=True);assert not errs,errs;b.close()
