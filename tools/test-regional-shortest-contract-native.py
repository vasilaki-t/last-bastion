from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();raw=json.loads(Path(sys.argv[2]).read_text());reg=sys.argv[3]
prefix,pos,species,wrong,right,max_positions={
'crystal':('cm',{'x':38,'y':1},'prismWisp','crystal:titanGuard2','crystal:prismWisp3',15),
'marsh':('marsh',{'x':43,'y':25},'boneBandit','marsh:bandit4','marsh:necromancerGuard1',12),
'fire':('fire',{'x':39,'y':7},'flameWisp','fire:demonGuard2','fire:wisp3',18),
}[reg];active=raw['active'];active['activeRegion']=reg;local=active['regions'][reg];local['hero']=pos;local['contracts']['active']={'id':reg+':v1:h-'+species+'-3','startKills':{species:local['kills'][species]}};active['hero']['slots']=['sword',None,None,None,None];key='lb_forgotten_world_v2'

class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible')
 def st():return pg.evaluate('()=>__'+prefix+'()')
 before=st()['local'];assert before['hero']==pos and before['contracts']['active']==local['contracts']['active']
 hp={m['id']:m['hp'] for m in before['mobs'] if m['kind']==species};assert hp[right]>0 and hp[wrong]>0
 pg.locator('#'+prefix+'Guide').click();positions=[]
 for i in range(400):
  z=st()['local'];m={m['id']:m['hp'] for m in z['mobs'] if m['kind']==species}
  if m[right]<hp[right]:break
  pos=z['hero']
  if not positions or positions[-1]!=pos:positions.append(pos)
  pg.clock.run_for(135)
 assert m[right]<hp[right] and m[wrong]==hp[wrong],(m,hp,positions)
 assert len(positions)<max_positions,positions
 assert z['contracts']['active']==local['contracts']['active'] and not errs,errs
 pg.locator('#'+prefix+'Back').click();pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible');assert st()['local']['contracts']['active']==local['contracts']['active']
 print('NATIVE REGIONAL SHORTEST GUIDE PASS',reg,len(positions),'positions; correct target hit, wrong target untouched; active contract reload preserved');b.close()
