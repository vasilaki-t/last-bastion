"""Actual native hunt/supply UI using a naturally completed Frost core-campaign seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='winter' and seed['regions']['winter']['completed'] and seed['hero']['unlockedSlots']==4 and not seed['regions']['winter'].get('contracts',{}).get('claimed',[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible')
 def st(r='frost'):return pg.evaluate('()=>__'+r+'()')
 def book():return st()['local']['contracts']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def close(r='frost'):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def board():
  close();nav('frost','journal');pg.locator('#frostPanelBody').evaluate('(e)=>e.scrollTop=e.scrollHeight');act('frost','contracts');assert pg.locator('#frostPanelBody').evaluate('(e)=>e.scrollTop===0')
 def cards():return pg.locator('[data-frost-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.frostContractId)')
 def drive(done,n=180):
  for i in range(n):
   if done():return
   close()
   if i%3==0:pg.locator('#frostGuide').click()
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#frostPotion').is_enabled():pg.locator('#frostPotion').click()
   pg.clock.run_for(1200)
  assert done(),st()
 def home(r):
  close(r);nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if st(r)['local']['hero']==({'x':9,'y':31} if r=='frost' else {'x':23,'y':18}):return
  assert st(r)['local']['hero']==({'x':9,'y':31} if r=='frost' else {'x':23,'y':18})
 assert book()=={'v':1,'claimed':[],'active':None}
 board();first=cards();assert len(first)==len(set(first))==4
 assert first[0]=='frost:v1:h-frostWolf-3',first
 pg.screenshot(path=f'/tmp/frost-contract-{w}-board.png')
 act('frost','contractaccept:'+first[0]);active=book()['active'];assert active['id']==first[0]
 assert pg.locator('[data-frost-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act=contractclaim]').is_disabled()
 close();pg.locator('#frostBack').click();pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible');assert book()['active']==active
 board();act('frost','contractguide')
 species=next(iter(active['startKills']));base=active['startKills'][species]
 drive(lambda:st()['local']['kills'][species]>base)
 board();pg.once('dialog',lambda d:d.dismiss());act('frost','contractcancel');assert book()['active']==active
 pg.once('dialog',lambda d:d.accept());act('frost','contractcancel');assert cards()==first
 act('frost','contractaccept:'+first[0]);assert book()['active']['startKills'][species]>base
 assert pg.locator('[data-frost-contract-progress]').inner_text().endswith('0/3')
 act('frost','contractguide');drive(lambda:book()['claimed']==[first[0]])
 assert st()['local']['stage']==5 and st()['hero']['unlockedSlots']==4 and st()['hero']['stats']['lifesteal']>=1 and book()['active'] is None
 assert pg.locator('#frostPanel').is_visible()
 new=cards();assert len(new)==4 and new!=first
 supply=next(x for x in new if x.startswith('frost:v1:ore-') or x.startswith('frost:v1:wood-'))
 required=int(supply.split('-')[-1]);res=supply.split(':')[-1].split('-')[0];before=st()['hero'][res]
 # If player already has enough ore, spend stock through real existing armor/tower upgrades.
 if before>=required and res=='wood':
  close();nav('frost','base');act('frost','basego')
  for _ in range(30):
   pg.clock.run_for(1000)
   if pg.locator('#frostPanel').is_visible():break
  for k in ['hp','armor','towers','guards']:
   while st()['hero'][res]>=required and pg.locator('[data-act="fort:'+k+'"]').is_enabled():act('frost','fort:'+k)
  board();assert supply in cards()
 before=st()['hero'][res]
 act('frost','contractaccept:'+supply);close()
 if before<required:
  board();act('frost','contractguide');drive(lambda:st()['hero'][res]>=required)
 assert st()['hero'][res]>=required
 # Native map-bound chronicle visits while the independent supply contract remains active.
 active_supply=book()['active'].copy()
 for _ in range(10):
  close();nav('frost','regions');assert pg.locator('[data-frost-chronicle]').is_visible()
  if len(st()['local']['landmarks'])==10:break
  before_count=len(st()['local']['landmarks']);q=pg.locator('#frostWorld [data-act^="landmark:"]').first
  assert q.is_enabled();q.click()
  for _ in range(120):
   if len(st()['local']['landmarks'])>before_count:break
   pg.clock.run_for(1200)
  assert len(st()['local']['landmarks'])>before_count
  assert book()['active']==active_supply
 close();nav('frost','regions');assert len(st()['local']['landmarks'])==10 and pg.locator('[data-frost-seal]').is_visible()
 assert pg.locator('#frostPanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth')
 pg.screenshot(path=f'/tmp/frost206-{w}-chronicle.png')
 close()
 # Save backed contract progress through cross-region return/revisit before claiming.
 home('frost');nav('frost','regions');act('frost','travel');pg.locator('#marshWorld').wait_for(state='visible')
 home('marsh');nav('marsh','regions');act('marsh','frosttravel');pg.locator('#frostWorld').wait_for(state='visible')
 assert book()['active']['id']==supply and st()['hero'][res]>=required and len(st()['local']['landmarks'])==10
 board();act('frost','contractguide')
 stock=st()['hero'][res];drive(lambda:book()['claimed']==[first[0],supply])
 assert st()['hero'][res]==stock-required and st()['local']['stage']==5
 assert not errs,errs
 pg.screenshot(path=f'/tmp/frost-contract-{w}-claimed.png');close();pg.locator('#frostBack').click();pg.locator('#forgottenBtn').click();pg.locator('#frostWorld').wait_for(state='visible');assert book()['claimed']==[first[0],supply] and len(st()['local']['landmarks'])==10
 print(w,locale,'PASS native Frost 4 offers, actual hunt, cancel/reaccept, actual stock collection/debit, cross-region active revisit, reload',flush=True);b.close()
