from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools,copy
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();fixture=Path(sys.argv[2]);mode=sys.argv[3]
backup=json.loads(fixture.read_text());primary=copy.deepcopy(backup)
if mode=='legacy':
 key='lb_forgotten_lands_v1';prefix='fl';target=primary;hero=primary
else:
 key='lb_forgotten_world_v2';prefix='chaos';target=primary['active']['regions']['chaos'];hero=primary['active']['hero'];primary['active']['activeRegion']='chaos';backup['active']['activeRegion']='chaos';primary['revision']+=1;primary['active']['revision']=primary['revision']
target['bastionHp']=target['bastionMax']-.375;hero['gold']+=321
raw=json.dumps(primary,separators=(',',':'));old=json.dumps(backup,separators=(',',':'));backupKey=key+'_backup'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+")){localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+");localStorage.setItem("+json.dumps(backupKey)+","+json.dumps(old)+");}")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click()
 def snapshot():
  st=pg.evaluate('()=>__'+prefix+'()');return (st,st) if mode=='legacy' else (st['local'],st['hero'])
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backupKey])
 pg.wait_for_function('()=>!!__'+prefix+'()')
 loc,h=snapshot();assert loc['bastionHp']==target['bastionHp'] and h['gold']==hero['gold'],(loc['bastionHp'],h['gold']);prior,bak0=bytes();
 if prior==raw:assert bak0==old
 else:
  v=json.loads(prior);z=v if mode=='legacy' else v['active']['regions']['chaos'];g=v if mode=='legacy' else v['active']['hero'];assert z['bastionHp']==target['bastionHp'] and g['gold']==hero['gold']
 pg.locator('#'+prefix+'Back').click();assert pg.locator('#forgottenBtn').is_visible()
 saved,bak=bytes();assert bak in (raw,prior) or json.loads(bak).get('revision',0)>=primary.get('revision',0);v=json.loads(saved);z=v if mode=='legacy' else v['active']['regions']['chaos'];g=v if mode=='legacy' else v['active']['hero']
 assert z['bastionHp']==target['bastionHp'] and g['gold']==hero['gold']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.wait_for_function('()=>!!__'+prefix+'()');loc,h=snapshot();assert loc['bastionHp']==target['bastionHp'] and h['gold']==hero['gold'];assert not errs,errs;print('NATIVE FRACTIONAL RECOVERY PASS',mode,loc['bastionHp'],h['gold'],'primary preferred, backup updated by normal autosave, reopen preserved')
 b.close()
