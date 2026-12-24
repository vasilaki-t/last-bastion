from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='marsh';assert 'ferryman' not in active['regions']['marsh']
asset=Path(sys.argv[5]).resolve();out=asset.parent;key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(out)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+");window.__marshLabels=[];const old=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(this.canvas.id==='marshMapCanvas')__marshLabels.push(t);return old.call(this,t,...a)}")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else ''));pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__marsh()')
 def nav(panel):pg.locator('#marshWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#marshWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#marshPanel').is_visible():pg.locator('#marshPanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 def map_state(stage):
  pg.evaluate('()=>__marshLabels=[]');nav('map');pg.screenshot(path=str(out/f'ferry-{w}-{lang}-map-{stage}.png'));labels=pg.evaluate('()=>__marshLabels')
  if stage==0:assert not any(t in labels for t in ('Mooring sign','Причальный знак','Ferryman cache','Тайник паромщика')),labels
  if stage==1:assert not any(t in labels for t in ('Ferryman cache','Тайник паромщика')),labels
  if stage==2:assert not any(t in labels for t in ('Mooring sign','Причальный знак')),labels
  close();return labels
 def map_tap(x,y):
  nav('map');canvas=pg.locator('#marshPanelBody .flMap');a,b=canvas.evaluate('''(m,q)=>{const r=m.getBoundingClientRect(),cs=getComputedStyle(m),l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,rr=parseFloat(cs.borderRightWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0,z=Math.min(m.width/48,m.height/34),dx=(m.width-48*z)/2,dy=(m.height-34*z)/2;return [r.left+l+((q[0]+.5)*z+dx)*(r.width-l-rr)/m.width,r.top+t+((q[1]+.5)*z+dy)*(r.height-t-bb)/m.height];}''',[x,y]);pg.mouse.click(a,b);assert not pg.locator('#marshPanel').is_visible()
 assert st()['local']['ferryman']==0
 nav('journal');assert pg.locator('[data-marsh-ferryman]').get_attribute('data-marsh-ferryman')=='0';before=bytes();pg.clock.run_for(1000);assert bytes()==before
 act('contracts');pg.locator('#marshWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior=st()['local'];close()
 labels=[];goals=[]
 for i,pos in enumerate([(9,25),(4,23),(2,27)]):
  labels.append(map_state(i))
  if i==2:
   # No auto reward for merely touching map/arriving; manually inspect revealed chest.
   map_tap(*pos)
   for j in range(400):
    loc=st()['local']
    if loc['hero']=={'x':pos[0],'y':pos[1]}:break
    pg.clock.run_for(135)
   assert st()['local']['ferryman']==2 and st()['local']['hero']=={'x':pos[0],'y':pos[1]}
   pg.screenshot(path=str(out/f'ferry-{w}-{lang}-cache.png'));pg.locator('#marshInteract').click()
  else:
   nav('journal');act('ferryman')
   for j in range(400):
    if st()['local']['ferryman']==i+1:break
    pg.clock.run_for(135)
  loc=st()['local'];assert loc['ferryman']==i+1,(i,loc['hero'],loc['ferryman']);assert abs(loc['hero']['x']-pos[0])+abs(loc['hero']['y']-pos[1])<=(1 if i==0 else 0);goals.append(loc['hero'])
  assert loc['stage']==prior['stage'] and loc['claimed']==prior['claimed'] and loc['contracts']['active']==book['active'] and loc['contracts']['claimed']==book['claimed'] and loc['remedy']==prior['remedy']
 nav('journal');assert pg.locator('[data-marsh-ferryman]').get_attribute('data-marsh-ferryman')=='3' and pg.locator('[data-act=ferryman]').count()==0
 pg.screenshot(path=str(out/f'ferry-{w}-{lang}-complete.png'));close();pg.locator('#marshBack').click()
 saved=json.loads(bytes()[0]);z=saved.get('active',saved);assert z['regions']['marsh']['ferryman']==3 and z['regions']['marsh']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}");pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible');nav('journal')
 assert pg.locator('[data-marsh-ferryman]').get_attribute('data-marsh-ferryman')=='3';assert pg.locator('[data-act=ferryman]').count()==0
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('MARSH FERRY PASS',w,lang,goals,'manual cache interaction, active contract and archive saved, map labels:',labels);b.close()
