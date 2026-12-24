from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();raw=json.loads(Path(sys.argv[2]).read_text());active=raw['active'];active['activeRegion']='winter';local=active['regions']['winter'];local['hero']={'x':34,'y':1};local['contracts']['active']={'id':'frost:v1:h-frostWolf-3','startKills':{'frostWolf':local['kills']['frostWolf']}};active['hero']['slots']=['sword',None,None,None,None];key='lb_forgotten_world_v2'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__frost()')
 before=st()['local'];assert before['hero']=={'x':34,'y':1} and before['contracts']['active']==local['contracts']['active']
 hp={m['id']:m['hp'] for m in before['mobs'] if m['kind']=='frostWolf'};assert hp['frost:wolf5']>0 and hp['frost:wolf3']>0
 pg.locator('#frostGuide').click();positions=[]
 for i in range(400):
  z=st()['local'];m={m['id']:m['hp'] for m in z['mobs'] if m['kind']=='frostWolf'}
  if m['frost:wolf5']<hp['frost:wolf5']:break
  pos=z['hero']
  if not positions or positions[-1]!=pos:positions.append(pos)
  pg.clock.run_for(135)
 assert m['frost:wolf5']<hp['frost:wolf5'] and m['frost:wolf3']==hp['frost:wolf3'],(m,hp,positions)
 assert len(positions)<45,positions
 assert z['contracts']['active']==local['contracts']['active'] and not errs,errs
 pg.locator('#frostBack').click();pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible');assert st()['local']['contracts']['active']==local['contracts']['active']
 print('NATIVE FROST SHORTEST GUIDE PASS',len(positions),'positions; wolf5 hit, wolf3 unchanged; active contract reload preserved');b.close()
