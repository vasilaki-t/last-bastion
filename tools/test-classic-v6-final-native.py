"""Native browser proof: genuine V5 save → V6 reader, fresh fixed solo V6, unchanged Easy, real relay V4."""
from pathlib import Path
from queue import Queue
from threading import Thread
import asyncio,json,os,sys
from playwright.sync_api import sync_playwright
from websockets.asyncio.server import serve
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server'))
from relay import Relay,MAX_SIZE
def relay_url():
 q=Queue()
 async def run():
  relay=Relay(resume_seconds=12)
  async with serve(relay.handler,'127.0.0.1',0,origins=['null',None],max_size=MAX_SIZE,close_timeout=1) as s:
   q.put(s.sockets[0].getsockname()[1]);await relay.broadcast_loop()
 Thread(target=lambda:asyncio.run(run()),daemon=True).start()
 return f'ws://127.0.0.1:{q.get(timeout=10)}'
INIT="localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));"
def openpg(b,url,size=(1280,800),raw=None,fixture=False):
 ctx=b.new_context(viewport={'width':size[0],'height':size[1]},locale='ru-RU',is_mobile=size[0]<500,has_touch=size[0]<500);pg=ctx.new_page();errs=[]
 pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 record='localStorage.setItem("lb_records_scoped_v2",JSON.stringify({"warrior|v5-normal|p1c":{wave:49,level:9,kills:123,won:false,at:1800000000000}}));localStorage.setItem("lb_history_v1",JSON.stringify({version:1,runs:[{id:"old-v5",hero:"warrior",difficulty:"v5-normal",mode:"solo",chapter:1,wave:49,level:9,kills:123,won:false,at:1800000000000,seconds:100}]}));' if fixture else ''
 pg.add_init_script(INIT+record+(f"localStorage.setItem('lb_run_v1',{json.dumps(raw)});" if raw else ''))
 pg.goto(Path(url).resolve().as_uri());return ctx,pg,errs
def enter(pg,v6,difficulty="normal"):
 # Settings are in the solo overlay, before choosing hero.
 pg.locator('#diff').select_option(difficulty)
 pg.locator('#wavesSel').select_option('50')
 pg.locator('#adapt').uncheck()
 pg.locator('#endless').uncheck()
 pg.locator('#heroes [data-h=warrior]').click()
 pg.wait_for_function('()=>!!__g()')
 assert pg.evaluate('x=>__g().campaignDifficultyRevision&&__g().campaignSoloV5&&!!__g().campaignSoloV6===x.v6&&__g().lastWave===50&&__g().difficultyId===x.difficulty&&!__g().adaptive',arg={'v6':v6,'difficulty':difficulty})
 pg.wait_for_function("()=>!!localStorage.getItem('lb_run_v1')")
 return pg.evaluate("()=>localStorage.getItem('lb_run_v1')")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 oldctx,old,errs=openpg(b,Path(os.environ.get('BASTION_V5_OLD_HTML',str(ROOT/'baseline-v5.html'))))
 oldraw=enter(old,False);assert json.loads(oldraw)['campaignSoloV5'] is True and 'campaignSoloV6' not in json.loads(oldraw);assert not errs,errs
 oldctx.close()
 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))),(320,568),oldraw)
 pg.locator('#resumeGo').click();pg.wait_for_function('()=>!!__g()')
 assert pg.evaluate('()=>__g().campaignDifficultyRevision&&__g().campaignSoloV5&&!__g().campaignSoloV6&&__g().lastWave===50&&__g().difficultyId==="normal"')
 assert not errs,errs;ctx.close()
 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))),(1280,800))
 fresh=enter(pg,True);assert json.loads(fresh)['campaignSoloV6'] is True
 assert not errs,errs;ctx.close()
 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))),(320,568),fresh)
 pg.locator('#resumeGo').click();pg.wait_for_function('()=>!!__g()')
 assert pg.evaluate('()=>__g().campaignSoloV6&&__g().lastWave===50')
 assert not errs,errs;ctx.close()
 print('Native V5 old source-generated save unchanged; genuine new 50-wave V6 and V6 reload on 320px pass',flush=True)
 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))));easy=enter(pg,False,'easy');assert json.loads(easy)['campaignSoloV5'] and not json.loads(easy)['campaignSoloV6'];ctx.close();print('Easy unchanged V5',flush=True)
 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))));hell=enter(pg,True,'hell');assert json.loads(hell)['campaignSoloV6'];assert pg.evaluate("()=>{const g=__g();g.wave=50;return Math.abs(g.diff.enemyHp-6.05)<1e-6&&Math.abs(g.diff.enemyDmg-4.50)<1e-6}");assert not errs,errs;ctx.close();print('Fresh Hell V6 actual late peak 6.05/4.50',flush=True)
 url=relay_url();a,host,eh=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))));c,guest,eg=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))),(320,568))
 for pg in [host,guest]:
  pg.locator('#coopBtn').click();pg.locator('#relayOptions summary').click();pg.locator('#relayUrl').fill(url)
 host.locator('#roomNew').click();host.wait_for_function("()=>!document.querySelector('#roomShow').hidden")
 guest.locator('#roomCode').fill(host.locator('#roomTxt').inner_text());guest.locator('#roomJoin').click()
 for pg in [host,guest]:pg.wait_for_function("()=>document.querySelector('#coopList').children.length===2")
 host.locator('#coopClassicWaves').select_option('50');host.locator('#coopClassicDiff').select_option('normal');host.locator('#coopClassicAdaptive').uncheck()
 for pg in [host,guest]:pg.locator('#coopReady').click()
 for pg in [host,guest]:
  pg.wait_for_function("()=>__g()?.playerCount===2&&!!__net()")
  assert pg.evaluate("()=>__g().campaignDifficultyRevision&&!__g().campaignSoloV5&&!__g().campaignSoloV6&&__g().lastWave===50&&!__net().desync")
 assert not eh+eg,eh+eg;a.close();c.close()
 print('Real local relay two browser peers 50-wave co-op V4, never V6',flush=True)

 ctx,pg,errs=openpg(b,Path(os.environ.get('BASTION_V6_HTML',str(ROOT/'docs/index.html'))),fixture=True)
 badge=pg.locator('#heroes [data-rec=warrior]')
 assert 'Старый соло-рекорд' in badge.text_content() and '49' in badge.text_content()
 enter(pg,True)
 # Deterministic browser record routing test using a simulated end event; not a played win.
 pg.evaluate("()=>{const g=__g();g.step=()=>{g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});};}")
 if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
 pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden")
 records=pg.evaluate("()=>JSON.parse(localStorage.getItem('lb_records_scoped_v2'))")
 assert records['warrior|v5-normal|p1c']['wave']==49 and records['warrior|v6-normal|p1c']['won']
 pg.locator('#again').click()
 pg.locator('#journalBtn').click();pg.locator('#journalBest').click()
 pg.locator('#journalMode').select_option('solo');pg.locator('#journalDiff').select_option('v6-normal')
 assert pg.locator('#journalRows .journalRow').count()==1 and 'v6' in pg.locator('#journalRows').inner_text()
 pg.locator('#journalDiff').select_option('v5-normal')
 assert pg.locator('#journalRows .journalRow').count()==1 and 'v5' in pg.locator('#journalRows').inner_text()
 pg.locator('#journalMode').select_option('coop')
 pg.wait_for_function("()=>document.querySelector('#journalDiff option[value=v6-normal]').disabled");assert pg.locator('#journalDiff option[value=v6-normal]').evaluate('e=>e.disabled')
 assert not errs,errs;ctx.close();b.close()
 print('Controlled simulated finish event: V6 solo record stored and visible, V5 history separate, V6 coop filter disabled; no gameplay win claimed',flush=True)
