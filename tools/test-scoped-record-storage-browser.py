"""Same-origin cached #196 and #197 migration; two current tabs and portable profile UI."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,sys,json,functools
base=Path(sys.argv[1]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(base)));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/'
old='lb_records_v1';new='lb_records_scoped_v2'
r={'wave':40,'level':9,'kills':123,'won':False,'at':1800000000000};win={**r,'wave':50,'won':True}
legacy='warrior|v4-normal|c';p1='warrior|v4-normal|p1c';p2='warrior|v4-normal|p2c';mage='mage|v4-normal|p1c';niva='niva|v4-normal|p1c'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1280,'height':800},locale='en-US',accept_downloads=True)
 ctx.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_mute','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));Object.defineProperty(window,'AudioContext',{configurable:true,value:class{constructor(){throw Error('Audio disabled in test')}}});")
 errors=[]
 def page(name):
  pg=ctx.new_page();pg.on('dialog',lambda d:d.accept());pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(30000);pg.goto(url+name);return pg
 def read(pg,key):return pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)||"{}")',key)
 def fight(pg,hero):
  pg.bring_to_front();pg.locator(f'#heroes [data-h={hero}]').click();pg.wait_for_function('()=>!!__g()&&!__net()')
  pg.evaluate("()=>{const g=__g();g.step=()=>{g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});};}")
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden")
 # #197 has written scoped legacy-v1 data; #196 tab boots first and keeps old parser state.
 orig=page('old197.html');orig.evaluate('(d)=>localStorage.setItem("lb_records_v1",JSON.stringify(d))',{legacy:r,p1:win,p2:r});orig.reload()
 cached=page('old196.html');a=page('candidate.html');btab=page('candidate.html')
 assert read(a,new)=={p1:win,p2:r}
 fight(cached,'warrior');assert p1 not in read(cached,old) and p2 not in read(cached,old);assert read(cached,new)=={p1:win,p2:r}
 print('PASS old writer did not erase migrated scoped records',flush=True)
 # Two already-open fixed tabs write distinct real result events sequentially.
 fight(a,'mage');fight(btab,'niva');assert set(read(a,new))=={p1,p2,mage,niva};assert read(a,new)[mage]['won'] and read(a,new)[niva]['won']
 assert read(a,old)[legacy]['won'];a.locator('#again').click();a.wait_for_function("()=>!document.querySelector('#start').hidden")
 assert 'Solo victory' in a.locator('#heroes [data-rec=niva]').text_content();assert 'Solo victory' in a.locator('#heroes [data-rec=warrior]').text_content()
 # Actual profile UI download, then restore in a fresh browser context on same origin.
 a.locator('#masteryPanel').evaluate('(el)=>el.open=true')
 # Capture the exact Blob emitted by the actual download button (browser sandbox may cancel file writes).
 a.evaluate("()=>{const old=URL.createObjectURL.bind(URL);URL.createObjectURL=(blob)=>{blob.text().then(value=>window.__profileExportBytes=value);return old(blob);};}")
 a.locator('#profileExport').click();a.wait_for_function('()=>!!window.__profileExportBytes');back=json.loads(a.evaluate('()=>window.__profileExportBytes'));assert set(back['sections'][new])=={p1,p2,mage,niva};assert back['sections'][old][legacy]['won']
 dest=b.new_context(viewport={'width':320,'height':740},locale='ru-RU');dest.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_mute','1');")
 pg=dest.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url+'candidate.html')
 pg.once('dialog',lambda d:d.accept());pg.locator('#profileImport').set_input_files({'name':'profile.json','mimeType':'application/json','buffer':json.dumps(back).encode()});pg.wait_for_function("()=>document.querySelector('#profileBackupStatus').textContent.includes('Профиль восстановлен')")
 assert read(pg,new)==back['sections'][new] and read(pg,old)[legacy]['won'];pg.reload();assert read(pg,new)==back['sections'][new]
 assert not errors,errors
 print('PASS actual #197 import migration, #196 cached writer, two current tabs, old mixed, four scoped results, actual profile download/restore/reload',flush=True);b.close()
s.shutdown()
