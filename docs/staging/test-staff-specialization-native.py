"""Native real seven-region specialization roundtrip from natural cycle1 old v4.
No game state writes after initial fixture. Smith visits/upgrades/modes/travel/reload via UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import os,json,sys,re
ROOT=Path(__file__).resolve().parents[1];w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];ru=locale.startswith('ru')
raw=(ROOT/'packages/core/test/fixtures/natural-chaos-complete-v4-old.json').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto((ROOT/'dist/debug-view.html').as_uri());pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def world():
  a=pg.evaluate("()=>JSON.parse(localStorage.getItem('lb_forgotten_world_v2'))");assert a['v']==4 and a['cycle']=='1';return a
 def live(r):return pg.evaluate('()=>__'+r+'()')
 def hero(r):return live(r) if r=='fl' else live(r)['hero']
 def local(r):return live(r) if r=='fl' else live(r)['local']
 def nav(r,panel):pg.locator(f'#{r}World [data-panel={panel}]').click()
 def do(r,act):pg.locator(f'#{r}World [data-act="{act}"]').click()
 def close(r):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def drive(pred,n=300,ms=135):
  for _ in range(n):
   if pred():return
   pg.clock.run_for(ms)
  assert pred(),'route timeout'
 def shop(r):
  close(r);nav(r,'gear');do(r,'smith' if r=='fl' else 'merchant')
  drive(lambda:pg.locator('#'+r+'Panel').is_visible(),400)
 def card(r):return pg.locator('#'+r+'World [data-staff-specialization]')
 home_pos={'chaos':{'x':27,'y':20},'fire':{'x':25,'y':30},'frost':{'x':9,'y':31},'marsh':{'x':23,'y':18},'cm':{'x':23,'y':18},'df':{'x':23,'y':18},'fl':{'x':23,'y':18}}
 region_names={'chaos':'chaos','fire':'fire','frost':'winter','marsh':'marsh','cm':'crystal','df':'deadforest','fl':'green'}
 def home(r):
  close(r);nav(r,'regions');do(r,'foresthome' if r=='fl' else 'home')
  drive(lambda:local(r)['hero']==home_pos[r],400)
 def travel(r,to):
  home(r);nav(r,'regions');do(r,'travel');pg.locator('#'+to+'World').wait_for(state='visible')
  assert world()['active']['activeRegion']==region_names[to]
 order=['chaos','fire','frost','marsh','cm','df','fl']
 for i,r in enumerate(order):
  shop(r);old=hero(r)
  if i==0:
   assert hero(r)['weaponLevels']['staff']==1 and card(r).get_attribute('data-staff-specialization')==''
   for rank in range(1,5):
    before=hero(r)['crystals'];do(r,'upgrade:staff');assert hero(r)['weaponLevels']['staff']==rank+1 and before-hero(r)['crystals']==rank*4
   assert card(r).get_attribute('data-staff-specialization')=='neutral'
  mode='focus' if i%2==0 else 'reach'
  before=hero(r);beforeworld=world()['active']['hero'];old_fields={k:v for k,v in before.items() if k!='staffSpecialization'}
  button=card(r).locator(f'[data-staff-choice={mode}]');assert button.is_enabled()
  text=button.inner_text();assert ('радиус ' if ru else 'range ')+('3' if mode=='focus' else '5') in text,text
  button.click();assert card(r).get_attribute('data-staff-specialization')==mode
  assert hero(r)['staffSpecialization']==mode and world()['active']['hero']['staffSpecialization']==mode
  assert {k:v for k,v in hero(r).items() if k!='staffSpecialization'}==old_fields
  # neutral is an explicit reversible option; it must omit optional field from canonical storage.
  card(r).locator('[data-staff-choice=neutral]').click()
  assert 'staffSpecialization' not in hero(r) and 'staffSpecialization' not in world()['active']['hero']
  card(r).locator(f'[data-staff-choice={mode}]').click()
  assert world()['active']['hero']['staffSpecialization']==mode
  print(r,mode,'rank5 exact stored, no other field change, neutral reversible',flush=True)
  if i==0:pg.screenshot(path=str(ROOT/'research'/f'staff-specialization-{w}.png'))
  if i<len(order)-1:travel(r,order[i+1]);assert world()['active']['hero']['staffSpecialization']==mode
 # Reload last active Green with staff mode preserved and no old history loss.
 pg.locator('#flPanelClose').click();print('pre reload',world()['active']['activeRegion'],flush=True);pg.reload();print('post reload',world()['active']['activeRegion'],flush=True);pg.locator('#forgottenBtn').click();print('visible',pg.locator('section[id$=World]:visible').evaluate_all('(a)=>a.map(x=>x.id)'), 'errs',errs, 'storage',world()['active']['activeRegion'],flush=True);pg.locator('#flWorld').wait_for(state='visible');nav('fl','gear')
 assert card('fl').get_attribute('data-staff-specialization')=='focus' and hero('fl')['weaponLevels']['staff']==5
 assert world()['active']['hero']['staffSpecialization']=='focus' and world()['cycle']=='1'
 assert not errs,errs
 print(f'PASS {w}x{h} {locale}: natural cycle1 v4, seven regions real smith UI choices and saved travel, Green reload retained rank5 focus; no page errors',flush=True);b.close()
