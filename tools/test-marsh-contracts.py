"""Actual native hunt/supply UI using a naturally completed Marsh core-campaign seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
seed=json.loads(raw);assert seed['activeRegion']=='marsh' and seed['regions']['marsh']['completed'] and seed['hero']['unlockedSlots']==3 and not seed['regions']['marsh'].get('contracts',{}).get('claimed',[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible')
 def st(r='marsh'):return pg.evaluate('()=>__'+r+'()')
 def book():return st()['local']['contracts']
 def nav(r,panel):pg.locator('#'+r+'World [data-panel='+panel+']').click()
 def act(r,a):pg.locator('#'+r+'World [data-act="'+a+'"]').click()
 def close(r='marsh'):
  if pg.locator('#'+r+'Panel').is_visible():pg.locator('#'+r+'PanelClose').click()
 def board():
  close();nav('marsh','journal');act('marsh','contracts')
 def cards():return pg.locator('[data-marsh-contract-id]').evaluate_all('(els)=>els.map(e=>e.dataset.marshContractId)')
 def drive(done,n=180):
  for i in range(n):
   if done():return
   close()
   if i%3==0:pg.locator('#marshGuide').click()
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#marshPotion').is_enabled():pg.locator('#marshPotion').click()
   pg.clock.run_for(1200)
  assert done(),st()
 def home(r):
  close(r);nav(r,'regions');act(r,'home')
  for _ in range(90):
   pg.clock.run_for(1500)
   if st(r)['local']['hero']=={'x':23,'y':18}:return
  assert st(r)['local']['hero']=={'x':23,'y':18}
 assert book()=={'v':1,'claimed':[],'active':None};assert st()['local']['landmarks']==[]
 board();first=cards();assert len(first)==len(set(first))==4
 assert first[0]=='marsh:v1:h-swampHound-3',first
 pg.screenshot(path=f'/tmp/marsh-contract-{w}-board.png')
 act('marsh','contractaccept:'+first[0]);active=book()['active'];assert active['id']==first[0]
 assert pg.locator('[data-marsh-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act=contractclaim]').is_disabled()
 close();pg.locator('#marshBack').click();pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible');assert book()['active']==active
 board();act('marsh','contractguide')
 species=next(iter(active['startKills']));base=active['startKills'][species]
 drive(lambda:st()['local']['kills'][species]>base)
 board();pg.once('dialog',lambda d:d.dismiss());act('marsh','contractcancel');assert book()['active']==active
 pg.once('dialog',lambda d:d.accept());act('marsh','contractcancel');assert cards()==first
 act('marsh','contractaccept:'+first[0]);assert book()['active']['startKills'][species]>base
 assert pg.locator('[data-marsh-contract-progress]').inner_text().endswith('0/3')
 act('marsh','contractguide');drive(lambda:book()['claimed']==[first[0]])
 assert st()['local']['stage']==5 and st()['hero']['unlockedSlots']==3 and st()['hero']['stats']['lifesteal']>=1 and book()['active'] is None
 assert pg.locator('#marshPanel').is_visible()
 new=cards();assert len(new)==4 and new!=first
 supply=next(x for x in new if x.startswith('marsh:v1:ore-') or x.startswith('marsh:v1:wood-'))
 required=int(supply.split('-')[-1]);res=supply.split(':')[-1].split('-')[0];before=st()['hero'][res]
 # If player already has enough ore, spend stock through real existing armor/tower upgrades.
 if before>=required and res=='wood':
  close();nav('marsh','base');act('marsh','basego')
  for _ in range(30):
   pg.clock.run_for(1000)
   if pg.locator('#marshPanel').is_visible():break
  for k in ['hp','armor','towers','guards']:
   while st()['hero'][res]>=required and pg.locator('[data-act="fort:'+k+'"]').is_enabled():act('marsh','fort:'+k)
  board();assert supply in cards()
 before=st()['hero'][res]
 act('marsh','contractaccept:'+supply);close()
 if before<required:
  board();act('marsh','contractguide');drive(lambda:st()['hero'][res]>=required)
 assert st()['hero'][res]>=required
 # Voluntary map travel and known landmark route never cancel the active supply.
 crossings={'westBridge':(15,12),'northBridge':(32,12),'southBridge':(17,23),'eastBridge':(31,24)}
 def walk_to(x,y):
  for _ in range(100):
   if st()['local']['hero']=={'x':x,'y':y}:return
   if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#marshPotion').is_enabled():pg.locator('#marshPotion').click()
   pg.clock.run_for(1200)
  assert st()['local']['hero']=={'x':x,'y':y},st()['local']['hero']
 def map_route(x,y):
  close();nav('marsh','map');canvas=pg.locator('#marshMapCanvas');canvas.scroll_into_view_if_needed()
  pt=canvas.evaluate('''(c,p)=>{const r=c.getBoundingClientRect(),s=getComputedStyle(c),l=parseFloat(s.borderLeftWidth)||0,t=parseFloat(s.borderTopWidth)||0,rr=parseFloat(s.borderRightWidth)||0,bb=parseFloat(s.borderBottomWidth)||0,z=Math.min(c.width/48,c.height/34),dx=Math.max(0,(c.width-48*z)/2),dy=Math.max(0,(c.height-34*z)/2);return {x:r.left+l+((p.x+.5)*z+dx)*(r.width-l-rr)/c.width,y:r.top+t+((p.y+.5)*z+dy)*(r.height-t-bb)/c.height};}''',{'x':x,'y':y})
  pg.mouse.click(pt['x'],pt['y']);assert not pg.locator('#marshPanel').is_visible();walk_to(x,y)
 before_book=book();before_stock=st()['hero'][res]
 for name,(x,y) in crossings.items():
  if 'marsh:landmark:'+name not in st()['local']['landmarks']:map_route(x,y)
 assert set('marsh:landmark:'+name for name in crossings)<=set(st()['local']['landmarks'])
 close();nav('marsh','journal');assert pg.locator('[data-marsh-chronicle]').is_visible();assert pg.locator('[data-marsh-seal="marsh:seal:fourCrossings"]').is_visible()
 # Real known discovery route button selects an exact registered map cell, not synthetic movement.
 here=st()['local']['hero'];name=max(crossings,key=lambda k:abs(crossings[k][0]-here['x'])+abs(crossings[k][1]-here['y']));act('marsh','landmark:marsh:landmark:'+name);walk_to(*crossings[name])
 assert book()==before_book and st()['hero'][res]==before_stock
 discovered=set(st()['local']['landmarks']);print(w,locale,'PASS actual boardwalk map travel, chronicle, seal and optional known landmark route with active supply',flush=True)
 # Save backed contract progress through cross-region return/revisit before claiming.
 home('marsh');nav('marsh','regions');act('marsh','travel');pg.locator('#cmWorld').wait_for(state='visible')
 home('cm');nav('cm','regions');act('cm','marshtravel');pg.locator('#marshWorld').wait_for(state='visible')
 assert book()['active']['id']==supply and st()['hero'][res]>=required and discovered<=set(st()['local']['landmarks'])
 board();act('marsh','contractguide')
 stock=st()['hero'][res];drive(lambda:book()['claimed']==[first[0],supply])
 assert st()['hero'][res]==stock-required and st()['local']['stage']==5
 assert not errs,errs
 pg.screenshot(path=f'/tmp/marsh-contract-{w}-claimed.png');close();pg.locator('#marshBack').click();pg.locator('#forgottenBtn').click();pg.locator('#marshWorld').wait_for(state='visible');assert book()['claimed']==[first[0],supply] and discovered<=set(st()['local']['landmarks'])
 print(w,locale,'PASS native Marsh 4 offers, actual hunt, cancel/reaccept, actual ore collection/debit, cross-region active revisit, reload',flush=True);b.close()
