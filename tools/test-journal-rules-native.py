from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,threading,functools,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();w,h=int(sys.argv[2]),int(sys.argv[3]);locale=sys.argv[4];fixed=sys.argv[5]=='fixed'
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
rows=[]
for i,(hero,diff,mode) in enumerate([('archer','exp33-hard','expedition'),('assassin','exp32-normal','expedition'),('frostwitch','exp31-normal','expedition'),('lera','exp30-normal','expedition'),('archer','v6-normal','solo'),('warrior','coop37-normal','coop')]):
 r={'id':'controlled-'+str(i),'hero':hero,'difficulty':diff,'mode':mode,'chapter':1,'wave':50,'level':20,'kills':1200,'won':True,'at':1700000000000+i,'seconds':360}
 if mode=='coop':r['partySize']=2
 rows.append(r)
raw=json.dumps({'version':1,'runs':rows},separators=(',',':'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_history_v1',"+json.dumps(raw)+")")
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
 pg.goto(origin+'/'+asset.name);pg.locator('#journalBtn').click();pg.locator('#journal').wait_for(state='visible')
 print('recent',pg.locator('#journalRows').inner_text(),flush=True)
 assert pg.locator('.journalRow').count()==6
 if fixed and locale.startswith('en'):
  assert not any('А'<=c<='я' for c in pg.locator('#journalRows').inner_text())
  assert 'rules exp33' in pg.locator('#journalRows').inner_text()
 pg.locator('#journalBest').click()
 def opts():return pg.locator('#journalDiff').evaluate('(e)=>[...e.options].filter(o=>!o.disabled&&!o.hidden).map(o=>[o.value,o.text])')
 for mode in ['solo','coop','expedition-coop','expedition']:
  pg.locator('#journalMode').select_option(mode)
  options=opts();print('mode',mode,'newRules',[o for o in options if o[0].startswith(('exp31','exp32','exp33','v6','coop37'))], 'duplicates',len(options)-len(set(o[0] for o in options)),flush=True)
  if fixed:
   assert all((mode=='expedition') for o in options if o[0].startswith(('exp31','exp32','exp33')))
   assert len(options)==len(set(o[0] for o in options))
  if mode=='expedition':
   for rule in ['exp31-normal','exp32-normal','exp33-hard']:
    pg.locator('#journalDiff').select_option(rule)
    assert pg.locator('.journalRow').count()==1
    print('rank',rule,pg.locator('#journalRows').inner_text(),flush=True)
 pg.locator('#journalRecent').click();
 if not pg.locator('[data-insight-retry]').first.is_visible():
  pg.locator('#journalInsights summary').first.click()
 print('retry dom',pg.locator('[data-insight-retry]').first.evaluate('(e)=>{let a=[];for(;e;e=e.parentElement){let r=e.getBoundingClientRect(),s=getComputedStyle(e);a.push([e.id,e.tagName,e.open,e.hidden,s.display,s.visibility,r.x,r.y,r.width,r.height])}return a}'),flush=True);pg.locator('[data-insight-retry]').first.scroll_into_view_if_needed();before=pg.evaluate("localStorage.getItem('lb_history_v1')");pg.locator('[data-insight-retry]').first.click();assert pg.locator('#journal').is_hidden();print('revisit',pg.locator('#realmHero').input_value(),pg.locator('#realmDifficulty').input_value(),pg.locator('#realmMsg').inner_text(),flush=True)
 assert pg.evaluate("localStorage.getItem('lb_history_v1')")==before==raw
 assert not errs,errs
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-revisit.png'));b.close()
