"""Actual independent 3/4-player browser clients through local relay only.
Controlled funding/position setup at common deterministic tick; purchases/movement
are real lockstep wire commands, not earned campaign progression."""
from pathlib import Path
from queue import Queue
from threading import Thread
import asyncio,os,sys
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
def openpg(b,html,small):
 c=b.new_context(viewport={'width':320 if small else 1100,'height':568 if small else 720},locale='ru-RU',is_mobile=small,has_touch=small);p=c.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.set_default_timeout(45000);p.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));");p.goto(Path(html).resolve().as_uri());return c,p,errs
def setup(b,heroes,legacy=False):
 u=relay_url();n=len(heroes);arr=[openpg(b,ROOT/'research'/('old36.html' if legacy and i==n-1 else 'live.html'),i%2==1) for i in range(n)];ps=[x[1] for x in arr];h=ps[0]
 for p,name in zip(ps,heroes):
  p.locator('#coopBtn').click();p.locator('#relayOptions summary').click();p.locator('#relayUrl').fill(u);p.locator('#coopHero').select_option(name)
 h.locator('#roomNew').click();h.wait_for_function("()=>!document.querySelector('#roomShow').hidden")
 code=h.locator('#roomTxt').inner_text()
 for p in ps[1:]:p.locator('#roomCode').fill(code);p.locator('#roomJoin').click()
 for p in ps:p.wait_for_function("n=>document.querySelector('#coopList').children.length===n",arg=n)
 h.locator('#coopClassicWaves').select_option('50');h.locator('#coopClassicDiff').select_option('normal');h.locator('#coopClassicAdaptive').uncheck();h.locator('#coopClassicEndless').uncheck()
 for p in ps[:n-1] if legacy else ps:p.locator('#coopAura37').check()
 for p in ps:p.locator('#coopReady').click()
 return arr,ps
def close(arr):
 for c,p,err in arr:
  assert not err,err;c.close()
def same_hash(ps,tick):
 for p in ps:p.wait_for_function('t=>__net()?.hashes.has(t)||__net()?.desync',arg=tick)
 hs=[p.evaluate('t=>__net().hashes.get(t)',tick) for p in ps];assert hs[0] and len(set(hs))==1 and all(p.evaluate('()=>!__net().desync') for p in ps),hs
 return hs[0]
def group(b,heroes):
 n=len(heroes);arr,ps=setup(b,heroes)
 for p in ps:
  p.wait_for_function('n=>__g()?.playerCount===n&&!!__net()',arg=n)
  assert p.evaluate("()=>__net().start.rules===37&&__g().lastWave===50&&__g().classicCoopAura37&&!__g().campaignSoloV5&&!__g().campaignSoloV6")
  if p.locator('#storyOv').is_visible():p.locator('#stSkip').click()
 ordered=ps[0].evaluate('()=>__net().start.heroes')
 assert sorted(ordered)==sorted(heroes) and all(p.evaluate('()=>__net().start.heroes')==ordered for p in ps)
 byslot={p.evaluate('()=>__net().me'):p for p in ps};assert len(byslot)==n
 h100=same_hash(ps,100);print(f'{n} ready tick100 {h100}',flush=True)
 # Install identical deterministic test setup before tick250 on every independent
 # client. No commands or funds are fabricated as earned gameplay.
 fixture_tick=max(p.evaluate('()=>__g().tick') for p in ps)+120
 for p in ps:
  p.evaluate("""tick=>{const g=__g(),step=g.step.bind(g);g.step=()=>{if(g.tick===tick){const old=g.cur,ids=g.heroIds(),w=g.w,b=g.bastionId;for(let i=0;i<ids.length;i++){g.view(i);g.gold=100000;const p=[[8,0],[0,8],[-8,0],[0,-8]][i];w.x[ids[i]]=p[0];w.y[ids[i]]=p[1];g.anchor={x:p[0],y:p[1]};g.heroMoveTo=null;g.heroMove={dx:0,dy:0};g.focus=-1;}g.view(old);g.nextWaveIn=1e6;g.refreshGrid();window.qaFixture=true;}return step();}}""",fixture_tick)
 for p in ps:p.wait_for_function('()=>window.qaFixture')
 def command(slot,c):
  assert byslot[slot].evaluate('c=>__net().send(c)',c),(slot,c)
 # Different guest owners purchase actual items via their own wire. No host item.
 command(1,{'t':'buy','item':'guardian_armor','plaza':True})
 command(2,{'t':'buy','item':'fortress_wall','plaza':True})
 if n==4:command(3,{'t':'buy','item':'guardian_armor','plaza':True})
 for p in ps:p.wait_for_function('()=>__g().w.armor[__g().bastionId]===10||__net().desync')
 assert all(p.evaluate('()=>!__net().desync') for p in ps)
 # Verify exact real purchase price and strongest-only aura, not sum.
 for slot,item in [(1,'guardian_armor'),(2,'fortress_wall')]+([(3,'guardian_armor')] if n==4 else []):
  info=byslot[slot].evaluate('id=>{const g=__g();return {gold:g.gold,price:g.recipePlan(g.item(id)).cost,owned:g.hero.items.includes(id),aura:g.stats.bastionArmorAura}}',item)
  assert info['owned'] and 100000-info['gold']==(2830 if slot==2 else 1100) and info['aura']==(5 if slot==2 else 3),info
 # Deterministic hash after actual purchase, before moving.
 tick=((max(p.evaluate('()=>__g().tick') for p in ps)+99)//100)*100+100
 ha=same_hash(ps,tick);print(f'{n} purchased max aura at tick{tick} {ha}',flush=True)
 command(2,{'t':'moveTo','x':-45,'y':0})
 try:
  for p in ps:p.wait_for_function('()=>__g().w.armor[__g().bastionId]===8||__net().desync',timeout=18000)
 except Exception:
  for p in ps:print(p.evaluate("()=>{const g=__g(),w=g.w;return {me:__net().me,tick:g.tick,armor:w.armor[g.bastionId],desync:__net().desync,positions:g.heroIds().map(i=>[w.x[i],w.y[i]]),move:g.heroMoveTo,near:g.nearShop(),focus:g.focusedEnemy(),state:g.state,alive:g.heroIds().map(i=>w.alive[i]),gold:g.gold,items:g.hero.items}}"),flush=True)
  raise
 assert all(p.evaluate('()=>!__net().desync') for p in ps)
 command(1,{'t':'moveTo','x':0,'y':45})
 if n==4:command(3,{'t':'moveTo','x':0,'y':-45})
 for p in ps:p.wait_for_function('()=>__g().w.armor[__g().bastionId]===5||__net().desync')
 assert all(p.evaluate('()=>!__net().desync') for p in ps)
 tick2=((max(p.evaluate('()=>__g().tick') for p in ps)+99)//100)*100+100
 hb=same_hash(ps,tick2)
 print(f'{n} peers rule37 order={ordered}: tick100={h100}, post-buy tick{tick}={ha}, after movement tick{tick2}={hb}; aura10→8→5 (max nearby, no stack), actual guest purchases and wire movement; no desync',flush=True);close(arr)
def mixed(b,heroes):
 arr,ps=setup(b,heroes,True);ps[0].wait_for_timeout(3700)
 assert all(p.evaluate('()=>!__g()') for p in ps) and ps[0].locator('#coopStart').is_disabled()
 print(f'{len(heroes)} peers with actual old36 client: new37 consent mismatch refused before game start',flush=True);close(arr)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 group(b,['warrior','mage','archer']);group(b,['shaman','saira','stoneguard','druid']);mixed(b,['sokol','necromancer','paladin','lera']);b.close()
