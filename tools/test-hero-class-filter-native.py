from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,threading,functools,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();w,h=int(sys.argv[2]),int(sys.argv[3]);locale=sys.argv[4];fixed=sys.argv[5]=='fixed'
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
 pg.goto(origin+'/'+asset.name);pg.locator('#defenseBtn').tap();pg.locator('#heroes button').first.wait_for(state='visible')
 pg.wait_for_function("()=>[...document.querySelectorAll('#heroes img')].every(i=>i.complete&&i.naturalWidth>0)")
 cards=pg.evaluate("""()=>[...document.querySelectorAll('#heroes button')].map(b=>{let im=b.querySelector('img'),t=b.querySelector('span'),r=b.getBoundingClientRect(),s=t.getBoundingClientRect();return {id:b.dataset.h,text:t.innerText,size:[im.naturalWidth,im.naturalHeight],box:[r.x,r.y,r.width,r.height],image:[im.width,im.height],overflow:[b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight,t.scrollWidth-t.clientWidth],inside:s.right<=r.right+1,src:im.src.slice(0,30),ratio:im.naturalWidth/im.naturalHeight}})""")
 assert len(cards)==24 and len({c['id'] for c in cards})==24 and all(c['inside'] for c in cards)
 print('all main cards',json.dumps(cards,ensure_ascii=False),flush=True)
 pg.locator('#heroes button[data-h=saira]').scroll_into_view_if_needed();pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-latest.png'))
 if fixed:
  pg.locator('#heroClassFilters').scroll_into_view_if_needed()
  storage=pg.evaluate("()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('lb_'))))")
  expected=pg.evaluate("()=>Object.fromEntries(['all','str','agi','int'].map(k=>[k,Object.entries(__ref.content.heroes).filter(([id,h])=>k==='all'||h.primary===k).map(([id])=>id)]))")
  for key in ['str','int','agi','all']:
   pg.locator(f'[data-hero-class-filter={key}]').tap()
   actual=pg.locator('#heroes button:visible').evaluate_all('(es)=>es.map(e=>e.dataset.h)')
   assert actual==expected[key],(key,actual,expected[key])
   assert pg.locator(f'[data-hero-class-filter={key}]').get_attribute('aria-pressed')=='true'
   print('actual filter',key,actual,pg.locator('#heroClassCount').inner_text(),flush=True)
   pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-filter-{key}.png'))
  assert pg.evaluate("()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('lb_'))))")==storage
  # The real hero journey link clears filter and reaches a specific hero from another class.
  pg.locator('[data-hero-class-filter=str]').tap();pg.locator('#masteryPanel summary').first.tap();pg.locator('#masteryHero').select_option('saira');pg.locator('[data-journey=campaign]').tap()
  assert pg.locator('#heroes button:visible').count()==24 and pg.locator('#heroes button[data-h=saira]').is_visible()
  # Filter again, select actual Saira; accepted launch resets default for later menu return.
  key=pg.evaluate("()=>__ref.content.heroes.saira.primary");pg.locator(f'[data-hero-class-filter={key}]').tap();assert pg.locator('#heroes button[data-h=saira]').is_visible()
  assert pg.locator('#heroes button:visible').count()==len(expected[key])

 # Latest hero is chosen by real visible card.
 pg.locator('#heroes button[data-h=saira]').tap();pg.wait_for_function("()=>__g()?.heroClassOf(0)==='saira'")
 skills=pg.evaluate("()=>[...document.querySelectorAll('#skills button')].map(b=>({id:b.id,title:b.title,visible:b.innerText,aria:b.getAttribute('aria-label'),icon:b.querySelector('img')?.naturalWidth??(b.querySelector('svg')?1:0),box:[b.offsetWidth,b.offsetHeight],overflow:b.scrollWidth-b.clientWidth}))")
 print('actual Saira skills',skills,flush=True)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-saira.png'))
 assert len(skills)==4 and all(x['icon']>0 for x in skills)
 if fixed:assert pg.locator('[data-hero-class-filter=all]').get_attribute('aria-pressed')=='true'
 assert not errs,errs;b.close()
