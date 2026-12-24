"""Recreated portable native QA harness. No test output is included.
Usage: python test-df-stealth-native.py BUILD_HTML FIXTURE_JSON PLANS_JSON WIDTH OUTPUT_DIR
The browser must be installed; CHROMIUM_EXECUTABLE can override /tmp/chromium.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,threading,functools,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from datetime import datetime,timedelta,timezone
asset,fixture,plans_file=map(lambda x:Path(x).resolve(),sys.argv[1:4]);w=int(sys.argv[4]);out=Path(sys.argv[5]);out.mkdir(parents=True,exist_ok=True)
plans=json.loads(plans_file.read_text());raw=json.loads(fixture.read_text());raw['active']['activeRegion']='deadforest';raw['active']['regions']['deadforest']['hero']={'x':21,'y':17}
key='lb_forgotten_world_v2';server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(asset.parent)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':844 if w<500 else 900},locale='ru-RU' if w<500 else 'en-US',has_touch=w<500,is_mobile=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/{asset.name}');pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def host():return pg.evaluate('()=>__df()')
 def storage():return pg.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes('forgotten')).sort().map(k=>[k,localStorage.getItem(k)]))")
 def journal():pg.locator('#dfWorld [data-panel=journal]').click()
 def action(a):return pg.locator('[data-dfs-action="'+a+'"]')
 def route(r):pg.locator('[data-dfs-route="'+r+'"]').click()
 def state():return pg.locator('.dfStealth').evaluate('(e)=>({status:e.dataset.dfsStatus,turn:Number(e.dataset.dfsTurn),hero:e.dataset.dfsHero,route:e.dataset.dfsRoute,marked:e.dataset.dfsMarked})')
 journal();before=host();pg.locator('#dfWorld [data-act=stealthstart]').click();entry=storage();assert host()==before
 albumkey='lb_fl_adventure_ledger_v1'
 def ledger():return pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',albumkey)
 assert ledger() is None
 assert state()['status']=='choose';pg.screenshot(path=str(out/f'{w}-choose.png'))
 route('west');assert not pg.locator('[data-dfs-routes]').is_visible() and state()['turn']==0;pg.screenshot(path=str(out/f'{w}-start.png'))
 pg.clock.run_for(3000);assert state()['turn']==0 and host()==before and storage()==entry
 cv=pg.locator('[data-dfs-map]');r=cv.bounding_box();pg.mouse.click(r['x']+5,r['y']+5);assert state()['turn']==0
 def drive(plan,status):
  for i,a in enumerate(plan):
   if a['kind']=='wait':action('wait').click()
   else:pg.locator('[data-dfs-dir="'+str(a['dx'])+','+str(a['dy'])+'"]').click()
   assert state()['turn']==i+1,(i,state(),a)
   if state()['marked']=='true' and i>0 and not (out/f'{w}-shrine.png').exists():pg.screenshot(path=str(out/f'{w}-shrine.png'))
  assert state()['status']==status,state();assert host()==before and storage()==entry
 drive(plans['caught'],'caught');assert ledger() is None;pg.screenshot(path=str(out/f'{w}-caught.png'));action('retry').click();assert state()['turn']==0 and state()['status']=='playing'
 r='west'
 if r!='west':action('choose').click();route(r)
 drive(plans['routes'][r],'won');assert ledger()=={'v':1,'stealth':{'west':56}};assert pg.locator('[data-dfs-album-feedback]').inner_text();pg.screenshot(path=str(out/f'{w}-won-west.png'))
 action('choose').click();route('center');drive(plans['routes']['center'],'won');assert ledger()=={'v':1,'stealth':{'west':56,'center':52}};pg.screenshot(path=str(out/f'{w}-won-center.png'))
 action('exit').click();assert pg.locator('.dfStealth').count()==0 and host()==before and storage()==entry and pg.locator('[data-adventure-album="2"]').count()==1
 pg.locator('#dfWorld [data-act=stealthstart]').click();route('east');action('wait').click();assert host()==before and storage()==entry
 pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible');assert host()==before and storage()==entry,(host()==before,storage()==entry);journal();assert pg.locator('[data-adventure-album="2"]').count()==1;assert ledger()=={'v':1,'stealth':{'west':56,'center':52}}
 assert not errs,errs
 result=dict(routes=ledger(),caught=len(plans['caught']),hostExact=True,storageExact=True,errors=errs)
 (out/f'{w}.json').write_text(json.dumps(result));print(json.dumps(result));b.close()
