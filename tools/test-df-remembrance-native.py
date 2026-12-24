from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='deadforest';assert 'remembrance' not in active['regions']['deadforest']
asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else '');key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__df()')
 def nav(panel):pg.locator('#dfWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#dfWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#dfPanel').is_visible():pg.locator('#dfPanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 assert st()['local']['remembrance']==0
 nav('journal');card=pg.locator('[data-df-remembrance]');assert card.get_attribute('data-df-remembrance')=='0'
 before=bytes();pg.clock.run_for(1000);assert before==bytes()
 act('contracts');pg.locator('#dfWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior_claims=st()['local']['claimed'];prior_stage=st()['local']['stage']
 close();goals=[]
 for i,pos in enumerate([(21,17),(13,5),(36,19),(21,17)]):
  nav('journal');assert pg.locator('[data-df-remembrance]').get_attribute('data-df-remembrance')==str(i);act('remembrance')
  for j in range(240):
   if st()['local']['remembrance']==i+1:break
   if st()['hero']['hp']<40:pg.locator('#dfPotion').click()
   pg.clock.run_for(500)
  loc=st()['local'];assert loc['remembrance']==i+1,(i,loc['hero'],loc['remembrance'])
  assert abs(loc['hero']['x']-pos[0])+abs(loc['hero']['y']-pos[1])<=1,(i,loc['hero'])
  goals.append(loc['hero']);assert loc['stage']==prior_stage and loc['claimed']==prior_claims and loc['contracts']['active']==book['active'] and loc['contracts']['claimed']==book['claimed']
 nav('journal');assert pg.locator('[data-df-remembrance]').get_attribute('data-df-remembrance')=='4';assert pg.locator('[data-act=remembrance]').count()==0
 pg.screenshot(path=f'/tmp/df-remembrance-{w}-{lang}.png')
 close();pg.locator('#dfBack').click();assert pg.locator('#forgottenBtn').is_visible()
 saved=json.loads(bytes()[0]);z=saved.get('active',saved);assert z['regions']['deadforest']['remembrance']==4 and z['regions']['deadforest']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');nav('journal')
 assert pg.locator('[data-df-remembrance]').get_attribute('data-df-remembrance')=='4';assert pg.locator('[data-act=remembrance]').count()==0
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('NATIVE DF REMEMBRANCE PASS',w,lang,raw['v'],goals,'one-time complete; active contract preserved')
 b.close()
