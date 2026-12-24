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

 close();nav('chaos','regions');keys=['lb_forgotten_world_v2','lb_forgotten_world_v2_backup'];before=pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',keys)
 act('chaos','passport')
 card=pg.locator('[data-expedition-passport]');assert '1/7' in card.inner_text() and '1/7000' in card.inner_text()
 assert pg.locator('[data-passport-region=chaos]').inner_text().startswith('✓') and '1/1000' in pg.locator('[data-passport-region=chaos]').inner_text()
 assert pg.locator('[data-passport-medal]').count()==0
 pg.clock.run_for(1000);assert pg.evaluate('(keys)=>keys.map(k=>localStorage.getItem(k))',keys)==before
 assert not errs,errs
 print('NATIVE REAL CONTRACT PASSPORT PASS',first[0],'1/7, 1/7000, no write')
 b.close()
