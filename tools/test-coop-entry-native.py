from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();w,h=int(sys.argv[2]),int(sys.argv[3]);locale=sys.argv[4];patched=sys.argv[5]=='fixed'
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,reduced_motion='reduce');pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 # No network/public room created. All external requests blocked; initial UI alone.
 pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
 pg.goto(origin+'/'+asset.name);pg.locator('#coopBtn').click();pg.locator('#coopOv').wait_for(state='visible')
 def info(tag):
  print(tag,pg.evaluate("""()=>Object.fromEntries(['coopMsg','coopNet','relayOptions','relayUrl','relayListBtn','relayPublic','relayPublicHint','roomNew','roomCode','roomJoin','roomShow','coopReady','coopStart','coopAura37','coopClose'].map(id=>{let e=document.getElementById(id);if(!e)return[id,null];let r=e.getBoundingClientRect();return [id,{text:e.innerText,value:e.value,disabled:e.disabled,hidden:e.hidden,box:[r.x,r.y,r.width,r.height]}]}))"""),flush=True);pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-{tag}.png'))
 info('entry');pg.locator('#relayOptions summary').click();info('relay-options')
 # No endpoint: click search only (will not dial).
 if patched:
  assert pg.locator('#coopReady').is_disabled()
  assert pg.locator('#relayListBtn').is_disabled() and pg.locator('#relayPublic').is_disabled()
  hint=pg.locator('#relayPublicHint').inner_text();assert ('Встроенного публичного сервера нет' if locale.startswith('ru') else 'No public relay is built in') in hint
  diag=pg.locator('#coopNet').inner_text();assert ('ещё не подключено' if locale.startswith('ru') else 'not connected yet') in diag
  pg.locator('#relayUrl').fill('https://invalid.test');assert pg.locator('#relayListBtn').is_disabled()
  pg.locator('#relayUrl').fill('wss://127.0.0.1:65534');assert pg.locator('#relayListBtn').is_enabled() and pg.locator('#relayPublic').is_enabled()
  pg.locator('#relayPublic').check();pg.locator('#relayUrl').fill('');assert pg.locator('#relayListBtn').is_disabled() and pg.locator('#relayPublic').is_disabled() and not pg.locator('#relayPublic').is_checked()
  info('no-relay-search')
 else:pg.locator('#relayListBtn').click();info('no-relay-search')
 assert not errs,errs;b.close()
