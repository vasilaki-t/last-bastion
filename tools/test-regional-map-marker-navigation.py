from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();raw=json.loads(Path(sys.argv[2]).read_text());reg=sys.argv[3];mode=sys.argv[4]
prefix,width,height,base,portal,water,home,start={
'fire':('fire',52,38,(25,29),(27,30),(13,27),(25,30),(22,30)),
'chaos':('chaos',58,42,(27,19),(31,20),(50,20),(27,20),(24,20)),
}[reg];active=raw['active'];active['activeRegion']=reg;local=active['regions'][reg];local['hero']={'x':start[0],'y':start[1]};key='lb_forgotten_world_v2'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible')
 def st():return pg.evaluate('()=>__'+prefix+'()')['local']
 def panel():return pg.locator('#'+prefix+'Panel')
 def navmap():pg.locator('#'+prefix+'World [data-panel=map]').click()
 def tap(p):
  canvas=pg.locator('#'+prefix+'MapCanvas');x,y=canvas.evaluate('''(m, q)=>{const r=m.getBoundingClientRect(),cs=getComputedStyle(m),l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,rr=parseFloat(cs.borderRightWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0,z=Math.min(m.width/q[2],m.height/q[3]),dx=(m.width-q[2]*z)/2,dy=(m.height-q[3]*z)/2;return [r.left+l+((q[0]+.5)*z+dx)*(r.width-l-rr)/m.width,r.top+t+((q[1]+.5)*z+dy)*(r.height-t-bb)/m.height];}''',[p[0],p[1],width,height]);pg.mouse.click(x,y)
 navmap();before=st()['hero'];tap(base)
 if mode=='baseline':
  assert panel().is_visible() and st()['hero']==before,(reg,st()['hero']);print('BASELINE MISMATCH',reg,'visible blocked Bastion marker silently ignored');b.close();sys.exit(0)
 assert not panel().is_visible(),'Bastion marker should route'
 for _ in range(200):
  loc=st()['hero']
  if abs(loc['x']-base[0])+abs(loc['y']-base[1])<=1:break
  pg.clock.run_for(135)
 loc=st()['hero'];assert abs(loc['x']-base[0])+abs(loc['y']-base[1])==1 and loc!={'x':base[0],'y':base[1]},loc
 # Ground map click on ordinary blocked terrain remains rejected.
 navmap();before=st()['hero'];tap(water);assert panel().is_visible() and st()['hero']==before
 # Return stone marker selects actual walkable tile, not automatic teleport/claim.
 tap(portal);assert not panel().is_visible()
 for _ in range(200):
  loc=st()['hero']
  if loc=={'x':portal[0],'y':portal[1]}:break
  pg.clock.run_for(135)
 assert st()['hero']=={'x':portal[0],'y':portal[1]},st()['hero']
 pg.locator('#'+prefix+'Interact').click()
 assert st()['hero']=={'x':home[0],'y':home[1]} and reg+':portal' in st()['claimed'],st()['hero']
 pg.clock.run_for(1400);assert st()['hero']=={'x':home[0],'y':home[1]},('walkback',st()['hero'])
 pg.locator('#'+prefix+'Back').click();pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible');assert st()['hero']=={'x':home[0],'y':home[1]} and reg+':portal' in st()['claimed']
 assert not errs,errs;print('NATIVE MAP MARKER PASS',reg,'blocked structure reached adjacent, water rejected, true portal cell plus explicit interaction teleported home');b.close()
