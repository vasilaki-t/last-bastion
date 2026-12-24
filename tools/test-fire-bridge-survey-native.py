from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='fire';assert 'bridgeSurvey' not in active['regions']['fire']
asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else '');key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible')
 pg.clock.pause_at(pg.evaluate("()=>Date.now()+100"))
 def st():return pg.evaluate('()=>__fire()')
 def nav(panel):pg.locator('#fireWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#fireWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#firePanel').is_visible():pg.locator('#firePanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 assert st()['local']['bridgeSurvey']==0
 nav('journal');card=pg.locator('[data-fire-bridge-survey]');assert card.get_attribute('data-fire-bridge-survey')=='0'
 before=bytes();pg.clock.run_for(1000);assert before==bytes()
 act('contracts');pg.locator('#fireWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior_claims=st()['local']['claimed'];prior_stage=st()['local']['stage']
 close();goals=[]
 trail=[]
 for i,pos in enumerate([(22,30),(32,19),(32,15),(22,30)]):
  nav('journal');assert pg.locator('[data-fire-bridge-survey]').get_attribute('data-fire-bridge-survey')==str(i);act('bridgesurvey')
  for j in range(300):
   loc=st()['local']
   if loc['bridgeSurvey']==i+1:break
   if i==2 and (not trail or trail[-1]!=loc['hero']):trail.append(loc['hero'])
   if st()['hero']['hp']<40:pg.locator('#firePotion').click()
   pg.clock.run_for(25 if i==2 else 500)
  loc=st()['local'];assert loc['bridgeSurvey']==i+1,(i,loc['hero'],loc['bridgeSurvey'])
  assert abs(loc['hero']['x']-pos[0])+abs(loc['hero']['y']-pos[1])<=(0 if i in [1,2] else 1),(i,loc['hero'])
  goals.append(loc['hero']);assert loc['stage']==prior_stage and loc['claimed']==prior_claims and loc['contracts']['active']==book['active'] and loc['contracts']['claimed']==book['claimed']
 assert trail==[{'x':32,'y':19},{'x':32,'y':18},{'x':32,'y':17},{'x':32,'y':16}],trail
 nav('journal');assert pg.locator('[data-fire-bridge-survey]').get_attribute('data-fire-bridge-survey')=='4';assert pg.locator('[data-act=bridgesurvey]').count()==0
 pg.screenshot(path=f'/tmp/fire-bridge-{w}-{lang}.png')
 close();pg.locator('#fireBack').click();assert pg.locator('#forgottenBtn').is_visible()
 saved=json.loads(bytes()[0]);z=saved.get('active',saved);assert z['regions']['fire']['bridgeSurvey']==4 and z['regions']['fire']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible');nav('journal')
 assert pg.locator('[data-fire-bridge-survey]').get_attribute('data-fire-bridge-survey')=='4';assert pg.locator('[data-act=bridgesurvey]').count()==0
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('NATIVE FIRE BRIDGE PASS',w,lang,raw['v'],goals,'one-time complete; active contract preserved')
 b.close()
