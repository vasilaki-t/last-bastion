from pathlib import Path
from queue import Queue
from threading import Thread
import asyncio,os,sys,json,time
from playwright.sync_api import sync_playwright
from websockets.asyncio.server import serve
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'server'))
from relay import Relay,MAX_SIZE
def relay_url():
 q=Queue()
 async def run():
  relay=Relay(resume_seconds=12)
  async with serve(relay.handler,'127.0.0.1',0,origins=['null',None],max_size=MAX_SIZE,close_timeout=1) as s:
   q.put(s.sockets[0].getsockname()[1]);await relay.broadcast_loop()
 Thread(target=lambda:asyncio.run(run()),daemon=True).start();return f'ws://127.0.0.1:{q.get(timeout=10)}'
def openpg(b,html,small=False):
 c=b.new_context(viewport={'width':320 if small else 1280,'height':568 if small else 800},locale='ru-RU',is_mobile=small,has_touch=small);p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.set_default_timeout(15000);p.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));");p.goto(Path(html).resolve().as_uri());return c,p,err
def lobby(b,hostfile,guestfile):
 u=relay_url();a,h,eh=openpg(b,hostfile);c,g,eg=openpg(b,guestfile,True)
 for p in (h,g):
  p.locator('#coopBtn').click();p.locator('#relayOptions summary').click();p.locator('#relayUrl').fill(u)
 h.locator('#roomNew').click();h.wait_for_function("()=>!document.querySelector('#roomShow').hidden")
 g.locator('#roomCode').fill(h.locator('#roomTxt').inner_text());g.locator('#roomJoin').click()
 for p in (h,g):p.wait_for_function("()=>document.querySelector('#coopList').children.length===2")
 h.locator('#coopClassicWaves').select_option('50');h.locator('#coopClassicDiff').select_option('normal');h.locator('#coopClassicAdaptive').uncheck();h.locator('#coopClassicEndless').uncheck()
 return a,h,eh,c,g,eg
def ready(h,g):
 for p in (h,g):p.locator('#coopReady').click()
def check_match(h,g,rules):
 for p in (h,g):
  p.wait_for_function("()=>__g()?.playerCount===2&&!!__net()")
  assert p.evaluate("x=>__net().start.rules===x&&__g().lastWave===50&&!!__g().classicCoopAura37===(x===37)&&!__g().campaignSoloV5&&!__g().campaignSoloV6&&!__net().desync",arg=rules)
 for p in (h,g): p.wait_for_function("()=>__net().hashes.has(100)||__g().tick>210")
 assert h.evaluate("()=>__net().hashes.get(100)") == g.evaluate("()=>__net().hashes.get(100)")
 assert h.evaluate("()=>!__net().desync") and g.evaluate("()=>!__net().desync")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 old=Path(os.environ.get('BASELINE36',str(ROOT/'baseline-36.html')));new=ROOT/'dist/debug-view.html'
 # Actual old source and new source agree on default legacy36.
 a,h,eh,c,g,eg=lobby(b,old,new);ready(h,g);check_match(h,g,36);assert not eh+eg,eh+eg;a.close();c.close();print('Legacy36: actual old source and new source share identical tick100 hash',flush=True)
 # New host requests 37, old guest advertises 36: reject before launch.
 a,h,eh,c,g,eg=lobby(b,new,old);h.locator('#coopAura37').check();ready(h,g);h.wait_for_timeout(3600);assert h.evaluate('()=>!__g()') and g.evaluate('()=>!__g()');assert h.locator('#coopStart').is_disabled();assert not eh+eg,eh+eg;a.close();c.close();print('Mixed old36/new37: no match starts after countdown; safe reject',flush=True)
 # Both new peers explicitly agree 37; checking before Ready is the consent.
 a,h,eh,c,g,eg=lobby(b,new,new);h.locator('#coopAura37').check();g.locator('#coopAura37').check();ready(h,g);check_match(h,g,37);assert not eh+eg,eh+eg
 # Controlled synthetic synchronized finish: verify record namespace, not gameplay victory.
 for q in (h,g):
  q.evaluate("()=>{const game=__g();game.step=()=>{game.state='won';game.events.push({t:'gameOver',won:true,wave:game.lastWave});};}")
  if q.locator('#storyOv').is_visible():q.locator('#stSkip').click()
 for q in (h,g):
  q.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden")
  assert q.evaluate("()=>Object.keys(JSON.parse(localStorage.getItem('lb_records_scoped_v2'))||{}).some(k=>k.endsWith('|coop37-normal|p2c'))")
 a.close();c.close();b.close();print('New37: both independent peers agree, tick100 hashes equal; separate group37 record (controlled finish event)',flush=True)
