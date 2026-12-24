from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import sys,threading,json,hashlib,base64
asset=Path(sys.argv[1]);w=int(sys.argv[2]);h=844 if w<500 else 900;out=asset.parent
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(out)));threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'
ids=['vera','sokol','niva','ravna','mirra'];results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if w<500 else 'en-US',is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];external=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));Math.random=()=>0.425;")
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else (external.append(r.request.url),r.abort()))
 for hero in ids:
  pg.goto(origin+'/'+asset.name);pg.locator('#defenseBtn').click();pg.locator('#heroes button').first.wait_for(state='visible');pg.wait_for_function("()=>[...document.querySelectorAll('#heroes img')].every(i=>i.complete&&i.naturalWidth>0)")
  cards=pg.evaluate("""()=>[...document.querySelectorAll('#heroes button')].map(b=>{const im=b.querySelector('img');return {id:b.dataset.h,w:im.naturalWidth,h:im.naturalHeight,src:im.src,display:[im.width,im.height]}})""");assert len(cards)==24 and len({c['id'] for c in cards})==24
  for c in cards:
   if c['id'] in ids:
    assert c['w']==508 and c['h']==508 and c['src'].startswith('data:image/jpeg;base64,');raw=base64.b64decode(c['src'].split(',')[1]);assert hashlib.sha256(raw).hexdigest()==hashlib.sha256((Path(__file__).resolve().parents[1]/'assets'/'heroes'/(c['id']+'.jpg')).read_bytes()).hexdigest()
  target=next(c for c in cards if c['id']==hero);btn=pg.locator(f'#heroes button[data-h={hero}]');btn.scroll_into_view_if_needed();pg.screenshot(path=str(out/f'{w}-{hero}-card.png'));btn.click();pg.wait_for_function("id=>__g()?.heroClassOf(0)===id",arg=hero)
  pg.wait_for_function("()=>document.querySelector('#portrait').style.backgroundImage.includes('data:image/jpeg;base64,')");hud=pg.locator('#portrait').evaluate("(e,s)=>({matches:e.style.backgroundImage.includes(s),w:e.clientWidth,h:e.clientHeight})",target['src']);assert hud['matches'],hud
  state=pg.evaluate("()=>{const g=__g(),h=g.hero;return {hero:g.heroClassOf(0),hp:g.w.hp[g.heroId],max:g.w.maxHp[g.heroId],primary:g.c.heroes[g.heroClassOf(0)].primary,skillKeys:Object.keys(h.skills)}}")
  pg.screenshot(path=str(out/f'{w}-{hero}-hud.png'));results.append({'id':hero,'hud':hud,'state':state,'portrait':target['display']});pg.evaluate('()=>{localStorage.clear();sessionStorage.clear()}')
 assert not errs,errs;assert not external,external;print(json.dumps(results,ensure_ascii=False));b.close()
