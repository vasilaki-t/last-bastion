"""Natural v4 world with controlled 31/55 raw boundary ranks; actual earned wallet.
Native actual two purchases and seven travel/stat/merchant checks, no post-seed direct writes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import os,json,sys
ROOT=Path(__file__).resolve().parents[1];w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];ru=locale.startswith('ru')
raw=(ROOT/'research/speed-native-boundary-v4.json').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto((ROOT/'dist/debug-view.html').as_uri());pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def world():return pg.evaluate("()=>JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))")
 def live(r):return pg.evaluate('()=>__'+r+'()')
 def hero(r):return live(r) if r=='fl' else live(r)['hero']
 def local(r):return live(r) if r=='fl' else live(r)['local']
 def nav(r,panel):pg.locator(f'#{r}World [data-panel={panel}]').click()
 def do(r,act):pg.locator(f'#{r}World [data-act="{act}"]').click()
 def close(r):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def drive(pred,n=300,ms=405):
  for _ in range(n):
   if pred():return
   pg.clock.run_for(ms)
  assert pred(),'route timeout'
 home_pos={'chaos':{'x':27,'y':20},'fire':{'x':25,'y':30},'frost':{'x':9,'y':31},'marsh':{'x':23,'y':18},'cm':{'x':23,'y':18},'df':{'x':23,'y':18},'fl':{'x':23,'y':18}}
 region_names={'chaos':'chaos','fire':'fire','frost':'winter','marsh':'marsh','cm':'crystal','df':'deadforest','fl':'green'}
 def home(r):
  close(r);nav(r,'regions');do(r,'foresthome' if r=='fl' else 'home');drive(lambda:local(r)['hero']==home_pos[r],400)
 def travel(r,to):
  home(r);nav(r,'regions');do(r,'travel');pg.locator('#'+to+'World').wait_for(state='visible');assert world()['active']['activeRegion']==region_names[to]
 def stats(r,k):return pg.locator(f'#{r}World [data-act="'+('soul:' if r=='fl' else 'stat:')+k+'"]')
 order=['chaos','fire','frost','marsh','cm','df','fl']
 for i,r in enumerate(order):
  nav(r,'stats');move=stats(r,'moveSpeed');attack=stats(r,'attackSpeed')
  if i==0:
   old=hero(r);assert old['stats']['moveSpeed']==31 and old['stats']['attackSpeed']==55
   assert move.is_enabled() and attack.is_enabled()
   text=move.inner_text();assert '135 ms → 135 ms' in text and '7 → 8/8' in text,text
   text=attack.inner_text();assert '270 ms → 135 ms' in text and '12 → 12/12' in text,text
   pg.screenshot(path=str(ROOT/'research'/f'speed-before-{w}.png'))
   move.click();assert hero(r)['stats']['moveSpeed']==32 and hero(r)['souls']==old['souls']-5
   attack.click();assert hero(r)['stats']['attackSpeed']==56 and hero(r)['souls']==old['souls']-10
   assert world()['active']['hero']['stats']['moveSpeed']==32
  a=hero(r);s=json.dumps(world(),sort_keys=True);assert a['stats']['moveSpeed']==32 and a['stats']['attackSpeed']==56
  assert move.is_disabled() and attack.is_disabled();assert '135 ms' in move.inner_text() and '8/8' in move.inner_text()
  # A disabled DOM click cannot spend soul or mutate saved state.
  move.evaluate('(e)=>e.click()');attack.evaluate('(e)=>e.click()');assert hero(r)==a and json.dumps(world(),sort_keys=True)==s
  close(r);nav(r,'gear');do(r,'merchant');drive(lambda:pg.locator('#'+r+'Panel').is_visible(),400)
  boot=pg.locator(f'#{r}World [data-act="buy:boots"]');a=hero(r);s=json.dumps(world(),sort_keys=True)
  assert 'boots' not in a['gear'] and boot.is_disabled()
  card=boot.locator('xpath=..');assert ('покупка недоступна' if ru else 'purchase unavailable') in card.inner_text()
  boot.evaluate('(e)=>e.click()');assert hero(r)==a and json.dumps(world(),sort_keys=True)==s
  print(r,'32/56 paid max, no-op clicks exact and actual max-speed boots disabled',flush=True)
  if i<len(order)-1:travel(r,order[i+1])
 close('fl');pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible');nav('fl','stats');assert hero('fl')['stats']['moveSpeed']==32 and hero('fl')['stats']['attackSpeed']==56;assert stats('fl','moveSpeed').is_disabled() and stats('fl','attackSpeed').is_disabled();assert not errs,errs
 print('PASS all seven actual paid guard UI, boundary purchases cost10 souls, legacy raw saved, reload',w,h,locale,flush=True);b.close()
