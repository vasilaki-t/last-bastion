from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);lang=sys.argv[3];raw=json.loads(Path(sys.argv[4]).read_text());active=raw.get('active',raw);active['activeRegion']='chaos';assert 'armsTrial' not in active['regions']['chaos']
asset=Path(sys.argv[5]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
html=f'http://127.0.0.1:{server.server_port}/{asset.name}'+('?en' if lang=='en' else '');key='lb_forgotten_world_v2';backup=key+'_backup';seed=json.dumps(raw)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce').new_page()
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(seed)+")")
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__chaos()')
 def nav(panel):pg.locator('#chaosWorld [data-panel='+panel+']').click()
 def act(q):pg.locator('#chaosWorld [data-act="'+q+'"]').click()
 def close():
  if pg.locator('#chaosPanel').is_visible():pg.locator('#chaosPanelClose').click()
 def bytes():return pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',[key,backup])
 assert st()['local']['armsTrial']==0
 nav('journal');card=pg.locator('[data-chaos-arms-trial]');assert card.get_attribute('data-chaos-arms-trial')=='0'
 before=bytes();pg.clock.run_for(1000);assert before==bytes()
 act('contracts');pg.locator('#chaosWorld [data-act^=contractaccept]').first.click();book=st()['local']['contracts'];assert book['active'];prior_claims=st()['local']['claimed'];prior_stage=st()['local']['stage']
 close();goals=[]
 nav('journal');act('armstrial')
 for j in range(250):
  if st()['local']['armsTrial']==1:break
  pg.clock.run_for(500)
 assert st()['local']['armsTrial']==1
 nav('journal');act('armsgear')
 for i in range(1,5):
  if st()['hero']['slots'][i] is not None:act('unequip:'+str(i))
 assert all(v is None for v in st()['hero']['slots'][1:])
 goals=[]
 for wid in ['sword','axe','hammer','staff','hook']:
  if wid in st()['local']['armsProof']:continue
  if not pg.locator('#chaosPanel').is_visible():nav('journal');act('armsgear')
  if st()['hero']['slots'][0]!=wid:act('equip:0:'+wid)
  assert st()['hero']['slots'][0]==wid
  nav('journal');act('armstrial')
  for j in range(300):
   loc=st()['local']
   if wid in loc['armsProof']:break
   if st()['hero']['hp']<40:pg.locator('#chaosPotion').click()
   pg.clock.run_for(500)
  loc=st()['local'];assert wid in loc['armsProof'],(wid,loc['hero'],loc['armsProof'])
  goals.append([wid,loc['hero']]);assert loc['stage']==prior_stage and loc['claimed']==prior_claims and loc['contracts']['active']==book['active'] and loc['contracts']['claimed']==book['claimed']
 nav('journal');act('armstrial')
 for j in range(300):
  if st()['local']['armsTrial']==2:break
  pg.clock.run_for(500)
 assert st()['local']['armsTrial']==2 and len(st()['local']['armsProof'])==5
 nav('journal');assert pg.locator('[data-chaos-arms-trial]').get_attribute('data-chaos-arms-trial')=='2';assert pg.locator('[data-act=armstrial]').count()==0
 pg.screenshot(path=f'/tmp/chaos-arms-{w}-{lang}.png')
 close();pg.locator('#chaosBack').click();assert pg.locator('#forgottenBtn').is_visible()
 saved=json.loads(bytes()[0]);z=saved.get('active',saved);assert z['regions']['chaos']['armsTrial']==2 and z['regions']['chaos']['contracts']['active']==book['active']
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');nav('journal')
 assert pg.locator('[data-chaos-arms-trial]').get_attribute('data-chaos-arms-trial')=='2';assert pg.locator('[data-act=armstrial]').count()==0
 if raw['v']==4:assert json.loads(bytes()[0])['history']==raw['history']
 assert not errs,errs;print('NATIVE CHAOS ARMS PASS',w,lang,raw['v'],goals,'one-time complete; active contract preserved')
 b.close()
