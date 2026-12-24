from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='crystal';s=active['regions']['crystal'];assert 'landmarks' not in s
asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else '');key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__cm()')
 def nav(panel):pg.locator('#cmWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#cmWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#cmPanel').is_visible():pg.locator('#cmPanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 assert st()['local']['landmarks']==[]
 nav('journal');card=pg.locator('[data-cm-chronicle]');assert '0/8' in card.inner_text()
 before=bytes();pg.clock.run_for(1000);assert before==bytes()
 # Actual accepted optional contract; chronicle walking must not alter its identity/claims.
 act('contracts');pg.locator('#cmWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior_claims=st()['local']['claimed'];prior_stage=st()['local']['stage']
 close();visited=[]
 for i in range(2):
  nav('journal');q=pg.locator('#cmWorld [data-act^=landmarknext]').first;dest=q.get_attribute('data-act').split(':',1)[1];q.click()
  for j in range(120):
   if dest in st()['local']['landmarks']:break
   if st()['hero']['hp']<40:pg.locator('#cmPotion').click()
   pg.clock.run_for(1000)
  assert dest in st()['local']['landmarks'],(dest,st()['local']['hero'],st()['local']['landmarks']);visited.append(dest)
  assert st()['local']['stage']==prior_stage and st()['local']['claimed']==prior_claims
  assert st()['local']['contracts']['active']==book['active'] and st()['local']['contracts']['claimed']==book['claimed']
 assert len(set(visited))==2
 nav('journal');card=pg.locator('[data-cm-chronicle]');assert pg.locator('[data-cm-landmark]').count()>=2
 assert pg.locator('#cmPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth')
 pg.screenshot(path=f'/tmp/crystal-chronicle-{w}-{lang}.png')
 close();pg.locator('#cmBack').click();assert pg.locator('#forgottenBtn').is_visible()
 before=json.loads(bytes()[0]);z=before.get('active',before)
 assert set(visited).issubset(z['regions']['crystal']['landmarks']);assert z['regions']['crystal']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible');nav('journal')
 assert set(visited).issubset(st()['local']['landmarks']);assert pg.locator('[data-cm-landmark]').count()>=2
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('NATIVE CRYSTAL CHRONICLE PASS',w,lang,raw['v'],visited,'contract preserved')
 b.close()
