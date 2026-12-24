"""Actual native hunt/supply UI using a naturally completed Crystal core-campaign seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='crystal' and seed['regions']['crystal']['completed'] and seed['hero']['unlockedSlots']==3 and not seed['regions']['crystal'].get('contracts',{}).get('claimed',[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible')
 def st(r='cm'):return pg.evaluate('()=>__'+r+'()')
 def book():return st()['local']['contracts']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def close(r='cm'):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def board():
  close();nav('cm','journal');act('cm','contracts')
 def cards():return pg.locator('[data-cm-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.cmContractId)')
 def drive(done,n=180):
  for i in range(n):
   if done():return
   close()
   if i%3==0:pg.locator('#cmGuide').click()
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#cmPotion').is_enabled():pg.locator('#cmPotion').click()
   pg.clock.run_for(1200)
  assert done(),st()
 def home(r):
  close(r);nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if st(r)['local']['hero']=={'x':23,'y':18}:return
  assert st(r)['local']['hero']=={'x':23,'y':18}
 assert book()=={'v':1,'claimed':[],'active':None}
 board();first=cards();assert len(first)==len(set(first))==4
 assert first[0]=='crystal:v1:h-crystalCrawler-3',first
 pg.screenshot(path=f'/tmp/cm-contract-{w}-board.png')
 act('cm','contractaccept:'+first[0]);active=book()['active'];assert active['id']==first[0]
 assert pg.locator('[data-cm-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act=contractclaim]').is_disabled()
 close();pg.locator('#cmBack').click();pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible');assert book()['active']==active
 board();act('cm','contractguide')
 species=next(iter(active['startKills']));base=active['startKills'][species]
 drive(lambda:st()['local']['kills'][species]>base)
 board();pg.once('dialog',lambda d:d.dismiss());act('cm','contractcancel');assert book()['active']==active
 pg.once('dialog',lambda d:d.accept());act('cm','contractcancel');assert cards()==first
 act('cm','contractaccept:'+first[0]);assert book()['active']['startKills'][species]>base
 assert pg.locator('[data-cm-contract-progress]').inner_text().endswith('0/3')
 act('cm','contractguide');drive(lambda:book()['claimed']==[first[0]])
 assert st()['local']['stage']==5 and st()['hero']['unlockedSlots']==3 and book()['active'] is None
 assert pg.locator('#cmPanel').is_visible()
 new=cards();assert len(new)==4 and new!=first
 supply=next(x for x in new if x.startswith('crystal:v1:o-'))
 required=int(supply.split('-')[-1]);before=st()['hero']['ore']
 # If player already has enough ore, spend stock through real existing armor/tower upgrades.
 if before>=required:
  close();nav('cm','base');act('cm','basego')
  for _ in range(30):
   pg.clock.run_for(1000)
   if pg.locator('#cmPanel').is_visible():break
  for k in ['hp','armor','towers','guards']:
   while st()['hero']['ore']>=required and pg.locator('[data-act="fort:'+k+'"]').is_enabled():act('cm','fort:'+k)
  board();assert supply in cards()
 before=st()['hero']['ore'];assert before<required,(before,required)
 act('cm','contractaccept:'+supply);act('cm','contractguide')
 drive(lambda:st()['hero']['ore']>=required)
 # Save backed contract progress through cross-region return/revisit before claiming.
 home('cm');nav('cm','regions');act('cm','travel');pg.locator('#dfWorld').wait_for(state='visible')
 home('df');nav('df','regions');act('df','crystaltravel');pg.locator('#cmWorld').wait_for(state='visible')
 assert book()['active']['id']==supply and st()['hero']['ore']>=required
 board();act('cm','contractguide')
 stock=st()['hero']['ore'];drive(lambda:book()['claimed']==[first[0],supply])
 assert st()['hero']['ore']==stock-required and st()['local']['stage']==5
 assert not errs,errs
 pg.screenshot(path=f'/tmp/cm-contract-{w}-claimed.png');close();pg.locator('#cmBack').click();pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible');assert book()['claimed']==[first[0],supply]
 print(w,locale,'PASS native Crystal 4 offers, actual hunt, cancel/reaccept, actual ore collection/debit, cross-region active revisit, reload',flush=True);b.close()
