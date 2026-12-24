from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='winter';assert 'recallTrial' not in active['regions']['winter']
asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else '');key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__frost()')
 def nav(panel):pg.locator('#frostWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#frostWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#frostPanel').is_visible():pg.locator('#frostPanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 assert st()['local']['recallTrial']==0
 nav('journal');card=pg.locator('[data-frost-recall]');assert card.get_attribute('data-frost-recall')=='0'
 before=bytes();pg.clock.run_for(1000);assert before==bytes()
 act('contracts');pg.locator('#frostWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior_claims=st()['local']['claimed'];prior_stage=st()['local']['stage']
 close();goals=[]
 for i,pos in enumerate([(6,31),None,(21,7)]):
  nav('journal');assert pg.locator('[data-frost-recall]').get_attribute('data-frost-recall')==str(i);act('recalltrial')
  for j in range(300):
   if st()['local']['recallTrial']==i+1:break
   if st()['hero']['hp']<40:pg.locator('#frostPotion').click()
   pg.clock.run_for(500)
  loc=st()['local'];assert loc['recallTrial']==i+1,(i,loc['hero'],loc['recallTrial'])
  if pos:assert abs(loc['hero']['x']-pos[0])+abs(loc['hero']['y']-pos[1])<=1,(i,loc['hero'])
  if i==1:assert 'frost:portal' in loc['claimed']
  goals.append(loc['hero']);assert loc['stage']==prior_stage and loc['contracts']['active']==book['active'] and loc['contracts']['claimed']==book['claimed']
 assert 'frost:landmark:summitPass' in st()['local']['landmarks']
 pg.locator('#frostReturn').click();loc=st()['local'];assert loc['recallTrial']==4 and st()['hero']['returnCd']>0 and loc['hero']==goals[1]
 goals.append(loc['hero'])
 nav('journal');assert pg.locator('[data-frost-recall]').get_attribute('data-frost-recall')=='4';assert pg.locator('[data-act=recalltrial]').count()==0
 pg.screenshot(path=f'/tmp/frost-recall-{w}-{lang}.png')
 close();pg.locator('#frostBack').click();assert pg.locator('#forgottenBtn').is_visible()
 saved=json.loads(bytes()[0]);z=saved.get('active',saved);assert z['regions']['winter']['recallTrial']==4 and z['regions']['winter']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible');nav('journal')
 assert pg.locator('[data-frost-recall]').get_attribute('data-frost-recall')=='4';assert pg.locator('[data-act=recalltrial]').count()==0
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('NATIVE FROST RECALL PASS',w,lang,raw['v'],goals,'one-time complete; active contract preserved')
 b.close()
