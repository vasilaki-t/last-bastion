from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json,sys,os,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];ru=lang.startswith('ru');asset=Path(sys.argv[4]).resolve();seed=Path(sys.argv[5]).read_text()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();html=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_lands_v1')&&!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_lands_v1',"+json.dumps(seed)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def snap():return pg.evaluate('__fl()')
 def click(sel):pg.locator(sel).click()
 def nav(n):click('#flWorld [data-panel='+n+']')
 def close():click('#flPanelClose')
 def drive(pred,n=120,ms=1350):
  for _ in range(n):
   if pred():return
   pg.clock.run_for(ms)
  assert pred(),'timed out'
 def audit(label):
  data=pg.evaluate("""()=>{const sels=['#flHead','#flHud','#flAlert','#flRaidHome','#flStage','#flQuest','#flGuide','#flNav','#flDpad','#flControls','#flActions','#flWeaponsHud','#flWeaponsHud button','#flActions button','#flNav button','#flPanelBody'];return sels.flatMap(s=>Array.from(document.querySelectorAll(s)).filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {selector:s,id:e.id,txt:e.tagName==='BUTTON'?e.textContent.trim().slice(0,50):'',b:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],clip:r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5,overflow:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1,hit:e.tagName==='BUTTON'?e.contains(hit):null,disabled:e.disabled||false};}));}""")
  if label in ['completion','warning','active']:
   bad=[x for x in data if x['clip'] or (x['overflow'] and x['selector']!='#flPanelBody') or (x['hit'] is False and not x['disabled'])]
   assert not bad,bad
  else:assert pg.locator('#flPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth'),label
  print(w,h,label,json.dumps(data,ensure_ascii=False),flush=True);pg.screenshot(path=f'/tmp/green218-{w}-{h}-{label}.png')
 assert snap()['completed']
 assert ('Мёртвый лес открыт' if ru else 'Dead Forest is open') in pg.locator('#flQuestText').inner_text()
 assert pg.locator('#flGuide').is_enabled() and pg.locator('#flGuide').get_attribute('aria-label')==('Открыть регионы мира' if ru else 'Open world regions')
 before=snap();click('#flGuide');assert pg.locator('#flPanel').is_visible() and pg.locator('[data-act=foresttravel]').count()==1 and snap()==before;close()
 # A real accepted side contract still uses the ordinary guide, not the World CTA.
 nav('journal');click('[data-act=contracts]')
 if not snap()['contracts']['active']:
  pg.locator('[data-act^="contractaccept:"]').first.click()
 click('[data-act=contractguide]');pg.clock.run_for(135);assert pg.locator('#flGuide').inner_text()==('К цели' if ru else 'To goal')
 click('#flGuide');assert not pg.locator('#flPanel').is_visible()
 nav('journal');click('[data-act=contracts]');pg.once('dialog',lambda d:d.accept());click('[data-act=contractcancel]');close();pg.clock.run_for(135)
 assert pg.locator('#flGuide').inner_text()==('Мир' if ru else 'World')
 print(w,'completion actual World CTA and real contract tracking preserved',flush=True)
 audit('completion')
 nav('base')
 if pg.locator('[data-act=periodicraid\\:on]').is_disabled():
  click('[data-act=basehome]');drive(lambda:pg.locator('#flPanel').is_visible())
 assert pg.locator('[data-act=periodicraid\\:on]').is_enabled();click('[data-act=periodicraid\\:on]');due=snap()['periodicRaid']['dueAt'];close()
 pg.keyboard.down('ArrowDown');pg.clock.run_for(1500);pg.keyboard.up('ArrowDown')
 drive(lambda:snap()['tick']>=due-300,n=90)
 assert pg.locator('#flRaidHome').is_visible();audit('warning')
 click('#flRaidHome');drive(lambda:abs(snap()['hero']['x']-24)+abs(snap()['hero']['y']-17)<=1,n=50)
 drive(lambda:snap()['periodicRaid']['active'],n=60)
 audit('active')
 for n in ['gear','stats','base','journal','map','regions']:
  nav(n);assert pg.locator('#flPanelBody').is_visible();audit(n);close()
 assert not errs,errs;print(w,h,lang,'PASS actual next region CTA/side contract, warning and active raid, six panels without clip or horizontal overflow',flush=True);b.close()
