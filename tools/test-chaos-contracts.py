"""Actual native hunt/supply UI using a naturally completed Chaos core-campaign seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='chaos' and seed['regions']['chaos']['completed'] and seed['hero']['unlockedSlots']==5 and not seed['regions']['chaos'].get('contracts',{}).get('claimed',[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def st(r='chaos'):return pg.evaluate('()=>__'+r+'()')
 def book():return st()['local']['contracts']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def close(r='chaos'):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def board():
  close();nav('chaos','journal');pg.locator('#chaosPanelBody').evaluate('(e)=>e.scrollTop=e.scrollHeight');act('chaos','contracts');assert pg.locator('#chaosPanelBody').evaluate('(e)=>e.scrollTop===0')
 def cards():return pg.locator('[data-chaos-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.chaosContractId)')
 def drive(done,n=180):
  for i in range(n):
   if done():return
   close()
   if i%3==0:pg.locator('#chaosGuide').click()
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#chaosPotion').is_enabled():pg.locator('#chaosPotion').click()
   pg.clock.run_for(1200)
  assert done(),st()
 def home(r):
  close(r);nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if st(r)['local']['hero']==({'x':27,'y':20} if r=='chaos' else {'x':25,'y':30}):return
  assert st(r)['local']['hero']==({'x':27,'y':20} if r=='chaos' else {'x':25,'y':30})
 assert book()=={'v':1,'claimed':[],'active':None}
 # Accept a real Fire board contract before returning to Chaos; preserve this exact book thereafter.
 home('chaos');nav('chaos','regions');act('chaos','travel');pg.locator('#fireWorld').wait_for(state='visible');nav('fire','journal');act('fire','contracts');q=pg.locator('#fireWorld [data-act^=contractaccept]').first;q.click();prior=st('fire')['local']['contracts'];assert prior['active']
 home('fire');nav('fire','regions');act('fire','chaostravel');pg.locator('#chaosWorld').wait_for(state='visible')
 board();first=cards();assert len(first)==len(set(first))==4
 assert first[0]=='chaos:v1:h-riftHound-3',first
 pg.screenshot(path=f'/tmp/chaos-contract-{w}-board.png')
 act('chaos','contractaccept:'+first[0]);active=book()['active'];assert active['id']==first[0]
 assert pg.locator('[data-chaos-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act=contractclaim]').is_disabled()
 close();pg.locator('#chaosBack').click();pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');assert book()['active']==active
 board();act('chaos','contractguide')
 species=next(iter(active['startKills']));base=active['startKills'][species]
 drive(lambda:st()['local']['kills'][species]>base)
 board();pg.once('dialog',lambda d:d.dismiss());act('chaos','contractcancel');assert book()['active']==active
 pg.once('dialog',lambda d:d.accept());act('chaos','contractcancel');assert cards()==first
 act('chaos','contractaccept:'+first[0]);assert book()['active']['startKills'][species]>base
 assert pg.locator('[data-chaos-contract-progress]').inner_text().endswith('0/3')
 act('chaos','contractguide');drive(lambda:book()['claimed']==[first[0]])
 assert st()['local']['stage']==5 and 'emberMantle' in st()['hero']['gear'] and st()['hero']['unlockedSlots']==5 and st()['hero']['stats']['lifesteal']>=1 and book()['active'] is None
 assert pg.locator('#chaosPanel').is_visible()
 new=cards();assert len(new)==4 and new!=first
 supply=next(x for x in new if x.startswith('chaos:v1:ore-') or x.startswith('chaos:v1:wood-'))
 required=int(supply.split('-')[-1]);res=supply.split(':')[-1].split('-')[0];before=st()['hero'][res]
 # If player already has enough ore, spend stock through real existing armor/tower upgrades.
 if before>=required and res=='wood':
  close();nav('chaos','base');act('chaos','basego')
  for _ in range(30):
   pg.clock.run_for(1000)
   if pg.locator('#chaosPanel').is_visible():break
  for k in ['hp','armor','towers','guards']:
   while st()['hero'][res]>=required and pg.locator('[data-act="fort:'+k+'"]').is_enabled():act('chaos','fort:'+k)
  board();assert supply in cards()
 before=st()['hero'][res]
 act('chaos','contractaccept:'+supply);close()
 if before<required:
  board();act('chaos','contractguide');drive(lambda:st()['hero'][res]>=required)
 assert st()['hero'][res]>=required
 active_supply=book()['active'].copy()
 # Save backed contract progress through cross-region return/revisit before claiming.
 home('chaos');nav('chaos','regions');act('chaos','travel');pg.locator('#fireWorld').wait_for(state='visible');assert st('fire')['local']['contracts']==prior;assert set(seed['regions']['fire'].get('landmarks',[])).issubset(st('fire')['local']['landmarks'])
 home('fire');nav('fire','regions');act('fire','chaostravel');pg.locator('#chaosWorld').wait_for(state='visible')
 assert book()['active']==active_supply and st()['hero'][res]>=required
 board();act('chaos','contractguide')
 stock=st()['hero'][res];drive(lambda:book()['claimed']==[first[0],supply])
 assert st()['hero'][res]==stock-required and st()['local']['stage']==5 and 'emberMantle' in st()['hero']['gear']
 assert not errs,errs
 pg.screenshot(path=f'/tmp/chaos-contract-{w}-claimed.png');close();pg.locator('#chaosBack').click();pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible');assert book()['claimed']==[first[0],supply] and st()['hero']['unlockedSlots']==5 and st()['hero']['gear'].count('emberMantle')==1
 # A completed optional contract must be archived by voluntary rebirth, never trigger it.
 home('chaos');nav('chaos','regions')
 key='lb_forgotten_world_v2'
 def rawworld():return pg.evaluate('(k)=>localStorage.getItem(k)',key)
 def rb(a):return pg.locator('#chaosWorld [data-act="rebirth:'+a+'"]')
 rb('open').click();rb('boon-resolve').click()
 if rb('save').count():
  rb('save').click();rb('boon-resolve').click()
 pre=rawworld();prev=json.loads(pre);assert prev['v']==3 and prev['regions']['chaos']['contracts']['claimed']==[first[0],supply]
 assert rb('confirm').is_disabled()
 with pg.expect_download() as d:rb('export').click()
 assert json.loads(d.value.path().read_text())==prev
 assert rb('confirm').is_disabled();rb('ack').click();assert rb('confirm').is_enabled()
 rb('cancel').click();assert rawworld()==pre
 rb('open').click();rb('boon-resolve').click()
 with pg.expect_download() as d:rb('export').click()
 assert json.loads(d.value.path().read_text())==prev
 rb('ack').click();rb('confirm').click();pg.locator('#flWorld').wait_for(state='visible')
 new=json.loads(rawworld());assert new['v']==4 and new['cycle']=='1' and new['revision']==prev['revision']+1
 assert new['history']['recent'][0]['regions']['chaos']['contracts']==2
 assert new['active']['hero']['unlockedSlots']==1 and new['active']['hero']['gear']==[] and list(new['active']['regions'])==['green']
 pg.locator('#flBack').click();pg.reload();pg.wait_for_function("async()=>{if(!navigator.locks?.query)return true;const x=await navigator.locks.query();return !x.held.some(l=>l.name==='lb-forgotten-world-exclusive')}")
 pg.locator('#forgottenBtn').click();pg.clock.run_for(300);pg.locator('#flWorld').wait_for(state='visible')
 reopened=json.loads(rawworld());assert reopened['v']==4 and reopened['cycle']=='1' and reopened['history']==new['history']
 pg.screenshot(path=f'/tmp/chaos-rebirth-contract-{w}-cycle1.png')
 print(w,locale,'PASS archive 2 Chaos contracts, backup/cancel/explicit rebirth + cycle1 reload',flush=True)
 print(w,locale,'PASS native Chaos 4 offers, actual hunt, cancel/reaccept, actual stock collection/debit, cross-region active revisit, reload',flush=True);b.close()
