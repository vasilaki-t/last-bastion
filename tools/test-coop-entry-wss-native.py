"""Two actual native browsers + isolated TLS WSS relay. No public server or real accounts."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from websockets.asyncio.server import serve
from queue import Queue
from threading import Thread
import asyncio,ssl,sys,functools,re,tempfile,subprocess
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();mode=sys.argv[2];mobile=int(sys.argv[3]);root=Path(sys.argv[4]).resolve();sys.path.insert(0,str(root/'server'))
from relay import Relay,MAX_SIZE
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}';url=origin+'/'+asset.name
certdir=Path(tempfile.mkdtemp(prefix='bastion-test-tls-'));subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(certdir/'local.key'),'-out',str(certdir/'local.crt'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
q=Queue()
async def relay_run():
 tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);tls.load_cert_chain(certdir/'local.crt',certdir/'local.key');relay=Relay(resume_seconds=25)
 async with serve(relay.handler,'127.0.0.1',0,ssl=tls,origins=[origin,None],max_size=MAX_SIZE,close_timeout=1) as s:
  q.put(s.sockets[0].getsockname()[1]);await relay.broadcast_loop()
Thread(target=lambda:asyncio.run(relay_run()),daemon=True).start();relay_url=f'wss://127.0.0.1:{q.get(timeout=10)}'
INIT="""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));
window.__testWires=[];window.__testPeers=[];
const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(...args){super(...args);if(String(args[0]).startsWith('wss://127.0.0.1:')){window.__testWires.push(this);this.addEventListener('message',e=>{try{const m=JSON.parse(e.data);if(m.t==='welcome')window.__testPeers.push(m.peer)}catch{}})}}};
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage','--ignore-certificate-errors']);errs=[]
 def ctx(w,h,locale):
  c=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500,ignore_https_errors=True,reduced_motion='reduce')
  c.grant_permissions(['clipboard-read','clipboard-write'],origin=origin)
  pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script(INIT);pg.set_default_timeout(20000);return c,pg
 hc,h=ctx(1280,800,'ru-RU');gc,g=ctx(mobile,700,'en-US')
 h.goto(url)
 if mode=='journey':
  h.locator('#realmBtn').click();h.locator('#realmHero').select_option('warrior');h.locator('#realmInvite').click()
 else:h.locator('#coopBtn').click()
 assert h.locator('#coopReady').is_disabled();h.locator('#relayOptions summary').click();h.locator('#relayUrl').fill(relay_url);h.locator('#roomNew').click();h.locator('#roomShow').wait_for(state='visible')
 assert h.locator('#coopReady').inner_text()=='Готов' and '✓ готов' not in h.locator('#coopList').inner_text();code=h.locator('#roomTxt').inner_text();h.locator('#roomCopy').click();invite=h.evaluate("()=>navigator.clipboard.readText()")
 assert 'room-'+code in invite and 'relay=' in invite and ('&expedition' in invite)==(mode=='journey'),invite
 print(mode,'actual host copy invite preserved room, mode and WSS URL',flush=True)
 g.goto(invite);g.locator('#coopOv').wait_for(state='visible');assert g.locator('#roomCode').input_value()==code;assert g.locator('#relayUrl').input_value().rstrip('/')==relay_url.rstrip('/')
 g.locator('#roomJoin').tap();g.locator('#roomShow').wait_for(state='visible')
 for pg in [h,g]:pg.wait_for_function("()=>document.querySelector('#coopList').children.length===2")
 g.locator('#roomCopy').tap();guest_invite=g.evaluate("()=>navigator.clipboard.readText()");assert guest_invite==invite
 print(mode,'actual invited mobile joined, guest copy button text',g.locator('#roomCopy').inner_text(),'ready',g.locator('#coopReady').inner_text(),flush=True)
 diagnostic=g.locator('#coopNet').inner_text();roster=g.locator('#coopList').inner_text();print(mode,'EN diagnostic:',diagnostic,'roster:',roster.replace('\n',' / '),flush=True)
 if 'candidate' in asset.stem:
  assert not re.search('[А-Яа-яЁё]',diagnostic+roster),(diagnostic,roster)
  assert '(you)' in roster and 'connected' in diagnostic and 'Version' in diagnostic
  assert 'Версия' in h.locator('#coopNet').inner_text() and '(вы)' in h.locator('#coopList').inner_text()
 g.screenshot(path=str(asset.parent/f'{asset.stem}-{mode}-{mobile}-lobby.png'))
 h.locator('#coopHero').select_option('warrior');g.locator('#coopHero').select_option('mage')
 if mode=='classic':
  h.locator('#coopAura37').check();g.locator('#coopAura37').check();h.wait_for_timeout(350);assert h.locator('#coopReady').is_enabled() and g.locator('#coopReady').is_enabled();print('both selected rules37, still not ready',h.locator('#coopList').inner_text(),flush=True)
 # Real lobby ready state, hold second client until reconnect verified.
 h.locator('#coopReady').click()
 old=g.evaluate("()=>__testPeers[0]");g.evaluate("()=>__testWires.filter(w=>w.readyState===WebSocket.OPEN).at(-1).close(4005,'test local loss')");gc.set_offline(True)
 h.wait_for_function("()=>document.querySelector('#coopMsg').textContent.includes('Старт приостановлен')")
 assert h.locator('#coopStart').is_disabled();h.wait_for_timeout(3300);assert not h.evaluate("()=>!!__g()")
 gc.set_offline(False);g.wait_for_function("()=>__testPeers.length>=2",timeout=20000);assert g.evaluate("()=>__testPeers.at(-1)")==old
 for pg in [h,g]:pg.wait_for_function("()=>document.querySelector('#coopList').children.length===2")
 # In journey readiness may be reset due changed party count; ready both as necessary.
 for pg in [h,g]:
  if pg.locator('#coopReady').inner_text() in ['Готов','Ready']:pg.locator('#coopReady').click()
 for pg in [h,g]:
  pg.wait_for_function("()=>__g()?.playerCount===2&&!!__net()",timeout=30000)
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  assert pg.evaluate("()=>!!__g().expedition")==(mode=='journey')
  assert not pg.evaluate("()=>__net().desync")
 h.locator('#wave').click()
 for pg in [h,g]:pg.wait_for_function("()=>__g().tick>=120&&__g().wave>=1",timeout=30000)
 a,bh=[dict(pg.evaluate("()=>Array.from(__net().hashes.entries())")) for pg in [h,g]];common=set(a)&set(bh);assert common and all(a[k]==bh[k] for k in common),(a,bh)
 print(mode,'actual match common synchronized hashes',sorted(common),flush=True)
 # In-match disconnect from mobile, real waiting status and frozen lockstep.
 g.evaluate("()=>__testWires.filter(w=>w.readyState===WebSocket.OPEN).at(-1).close(4005,'test local loss')");gc.set_offline(True)
 h.locator('#netWait').wait_for(state='visible',timeout=15000);g.locator('#netWait').wait_for(state='visible',timeout=15000)
 for pg in [h,g]:
  box=pg.locator('#netWait').bounding_box();v=pg.viewport_size;assert box['x']>=0 and box['x']+box['width']<=v['width']+1 and box['y']>=0 and box['y']+box['height']<=v['height']+1,box
  assert pg.locator('#netLeave').is_visible()
 tick=h.evaluate("()=>__g().tick");h.wait_for_timeout(1000);assert h.evaluate("()=>__g().tick")==tick
 print(mode,'actual connection lost freeze tick',tick,'mobile status',g.locator('#netStatus').inner_text(),'help',g.locator('#netHelp').inner_text(),flush=True);g.screenshot(path=str(asset.parent/f'{asset.stem}-{mode}-{mobile}-waiting.png'))
 gc.set_offline(False);g.wait_for_function("()=>__testPeers.length>=3",timeout=20000);assert g.evaluate("()=>__testPeers.at(-1)")==old
 for pg in [h,g]:
  pg.wait_for_function("t=>__g().tick>t+120&&!__net().desync",arg=tick,timeout=30000);assert pg.locator('#netWait').is_hidden()
 a,bh=[dict(pg.evaluate("()=>Array.from(__net().hashes.entries())")) for pg in [h,g]];common=set(a)&set(bh);assert common and max(common)>tick and all(a[k]==bh[k] for k in common),(a,bh)
 print(mode,'PASS same peer ID after two losses, shared hashes after recovery',sorted(common),'mobile',mobile,flush=True)
 assert not errs,errs
 h.screenshot(path=str(asset.parent/f'{asset.stem}-{mode}-{mobile}-resumed.png'));b.close()
