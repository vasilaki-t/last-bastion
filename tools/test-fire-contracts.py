"""Actual native hunt/supply UI using a naturally completed Fire core-campaign seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='fire' and seed['regions']['fire']['completed'] and seed['hero']['unlockedSlots']==4 and not seed['regions']['fire'].get('contracts',{}).get('claimed',[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible')
 def st(r='fire'):return pg.evaluate('()=>__'+r+'()')
 def book():return st()['local']['contracts']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def close(r='fire'):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def board():
  close();nav('fire','journal');pg.locator('#firePanelBody').evaluate('(e)=>e.scrollTop=e.scrollHeight');act('fire','contracts');assert pg.locator('#firePanelBody').evaluate('(e)=>e.scrollTop===0')
 def cards():return pg.locator('[data-fire-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.fireContractId)')
 def drive(done,n=180):
  for i in range(n):
   if done():return
   close()
   if i%3==0:pg.locator('#fireGuide').click()
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#firePotion').is_enabled():pg.locator('#firePotion').click()
   pg.clock.run_for(1200)
  assert done(),st()
 def home(r):
  close(r);nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if st(r)['local']['hero']==({'x':25,'y':30} if r=='fire' else {'x':9,'y':31}):return
  assert st(r)['local']['hero']==({'x':25,'y':30} if r=='fire' else {'x':9,'y':31})
 prior=seed['regions']['winter']['contracts'];assert book()=={'v':1,'claimed':[],'active':None}
 board();first=cards();assert len(first)==len(set(first))==4
 assert first[0]=='fire:v1:h-emberHound-3',first
 pg.screenshot(path=f'/tmp/fire-contract-{w}-board.png')
 act('fire','contractaccept:'+first[0]);active=book()['active'];assert active['id']==first[0]
 assert pg.locator('[data-fire-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act=contractclaim]').is_disabled()
 close();pg.locator('#fireBack').click();pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible');assert book()['active']==active
 board();act('fire','contractguide')
 species=next(iter(active['startKills']));base=active['startKills'][species]
 drive(lambda:st()['local']['kills'][species]>base)
 board();pg.once('dialog',lambda d:d.dismiss());act('fire','contractcancel');assert book()['active']==active
 pg.once('dialog',lambda d:d.accept());act('fire','contractcancel');assert cards()==first
 act('fire','contractaccept:'+first[0]);assert book()['active']['startKills'][species]>base
 assert pg.locator('[data-fire-contract-progress]').inner_text().endswith('0/3')
 act('fire','contractguide');drive(lambda:book()['claimed']==[first[0]])
 assert st()['local']['stage']==5 and 'emberMantle' in st()['hero']['gear'] and st()['hero']['unlockedSlots']==4 and st()['hero']['stats']['lifesteal']>=1 and book()['active'] is None
 assert pg.locator('#firePanel').is_visible()
 new=cards();assert len(new)==4 and new!=first
 supply=next(x for x in new if x.startswith('fire:v1:ore-') or x.startswith('fire:v1:wood-'))
 required=int(supply.split('-')[-1]);res=supply.split(':')[-1].split('-')[0];before=st()['hero'][res]
 # If player already has enough ore, spend stock through real existing armor/tower upgrades.
 if before>=required and res=='wood':
  close();nav('fire','base');act('fire','basego')
  for _ in range(30):
   pg.clock.run_for(1000)
   if pg.locator('#firePanel').is_visible():break
  for k in ['hp','armor','towers','guards']:
   while st()['hero'][res]>=required and pg.locator('[data-act="fort:'+k+'"]').is_enabled():act('fire','fort:'+k)
  board();assert supply in cards()
 before=st()['hero'][res]
 act('fire','contractaccept:'+supply);close()
 if before<required:
  board();act('fire','contractguide');drive(lambda:st()['hero'][res]>=required)
 assert st()['hero'][res]>=required
 active_supply=book()['active'].copy()
 for _ in range(11):
  close();nav('fire','regions');assert pg.locator('[data-fire-chronicle]').is_visible()
  count=len(st()['local']['landmarks'])
  if count==11:break
  pg.locator('[data-act^="landmark:"]').first.click()
  for _ in range(120):
   pg.clock.run_for(1200)
   if len(st()['local']['landmarks'])>count:break
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#firePotion').is_enabled():pg.locator('#firePotion').click()
  assert len(st()['local']['landmarks'])>count,st();assert book()['active']==active_supply
 close();nav('fire','regions');assert len(st()['local']['landmarks'])==11
 seal=pg.locator('[data-fire-seal]');assert seal.count()==1
 assert pg.locator('#firePanelBody').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
 seal.scroll_into_view_if_needed();pg.screenshot(path=f'/tmp/fire210-{w}-chronicle.png')
 # Save backed contract progress through cross-region return/revisit before claiming.
 home('fire');nav('fire','regions');act('fire','travel');pg.locator('#frostWorld').wait_for(state='visible');assert st('frost')['local']['contracts']==prior;assert set(seed['regions']['winter'].get('landmarks',[])).issubset(st('frost')['local']['landmarks'])
 home('frost');nav('frost','regions');act('frost','firetravel');pg.locator('#fireWorld').wait_for(state='visible')
 assert book()['active']==active_supply and st()['hero'][res]>=required and len(st()['local']['landmarks'])==11
 board();act('fire','contractguide')
 stock=st()['hero'][res];drive(lambda:book()['claimed']==[first[0],supply])
 assert st()['hero'][res]==stock-required and st()['local']['stage']==5 and 'emberMantle' in st()['hero']['gear']
 assert not errs,errs
 pg.screenshot(path=f'/tmp/fire-contract-{w}-claimed.png');close();pg.locator('#fireBack').click();pg.locator('#forgottenBtn').click();pg.locator('#fireWorld').wait_for(state='visible');assert book()['claimed']==[first[0],supply] and st()['hero']['unlockedSlots']==4 and st()['hero']['gear'].count('emberMantle')==1 and len(st()['local']['landmarks'])==11 and st()['hero']['slots'][4] is None
 print(w,locale,'PASS native Fire 4 offers, actual hunt, cancel/reaccept, actual stock collection/debit, all 11 map landmarks and seal, cross-region active revisit, reload',flush=True);b.close()
