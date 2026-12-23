"""Real contract board interaction; no save or simulation mutation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))");pg.clock.install()
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(300)
 def st():return pg.evaluate('()=>__fl()')
 def board():
  if pg.locator('#flPanel').is_visible():pg.locator('#flPanelClose').click()
  pg.locator('[data-panel="journal"]').click();pg.locator('[data-act="contracts"]').click()
 def close():
  if pg.locator('#flPanel').is_visible():pg.locator('#flPanelClose').click()
 def drive(done,n=90):
  for _ in range(n):
   if done():return
   close()
   if pg.locator('#flGuide').is_enabled():pg.locator('#flGuide').click()
   pg.clock.run_for(2300)
   if st()['hp']<32 and st()['pots'] and pg.locator('#flPanel').is_hidden() and pg.locator('#flPotion').is_enabled():pg.locator('#flPotion').click()
  assert done(),st()
 board();assert pg.locator('[data-contract-offer]').count()==0;close()
 drive(lambda:st()['quest']>=1);assert st()['quest']==1
 board();offers=pg.locator('[data-contract-offer]').evaluate_all("(els)=>els.map(e=>e.dataset.contractOffer)");assert len(offers)==len(set(offers))==4
 cid=offers[0];assert cid=='green:v1:h-wolf-3',offers
 pg.locator('[data-act="contractaccept:'+cid+'"]').click();initial=st()['contracts']['active'];assert initial['startKills']['wolf']==st()['kills']['wolf']>=3
 assert pg.locator('[data-contract-offer]').count()==0 and pg.locator('[data-contract-progress]').inner_text().endswith('0/3')
 assert pg.locator('[data-act="contractclaim"]').is_disabled()
 close();pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert st()['contracts']['active']==initial
 board();pg.locator('[data-act="contractguide"]').click();drive(lambda:st()['kills']['wolf']>initial['startKills']['wolf'])
 board();pg.once('dialog',lambda d:d.dismiss());pg.locator('[data-act="contractcancel"]').click();assert st()['contracts']['active']==initial
 pg.once('dialog',lambda d:d.accept());pg.locator('[data-act="contractcancel"]').click();assert st()['contracts']['active'] is None
 assert pg.locator('[data-contract-offer]').evaluate_all("(els)=>els.map(e=>e.dataset.contractOffer)")==offers
 pg.locator('[data-act="contractaccept:'+cid+'"]').click();base=st()['contracts']['active']['startKills']['wolf'];assert base>initial['startKills']['wolf']
 assert pg.locator('[data-contract-progress]').inner_text().endswith('0/3')
 pg.locator('[data-act="contractguide"]').click();drive(lambda:cid in st()['contracts']['claimed'])
 assert st()['quest']==1 and st()['watchQuest']==0 and st()['kills']['wolf']>=base+3 and st()['contracts']['active'] is None
 board();assert cid not in pg.locator('[data-contract-offer]').evaluate_all("(els)=>els.map(e=>e.dataset.contractOffer)")
 pg.screenshot(path=f'/tmp/fl172-{w}-board.png');close();pg.locator('#flBack').click();pg.locator('#forgottenBtn').click();assert st()['contracts']['claimed']==[cid]
 print(w,locale,'actual hunt, cancel/reaccept, new baseline, NPC claim, next board, reload',flush=True)
 if 'supply' in sys.argv[4:]:
  board();pg.locator('[data-act="contractjournal"]').click();pg.locator('[data-act="guide"]').click();drive(lambda:st()['quest']>=2)
  board();offer=pg.locator('[data-contract-offer^="green:v1:s-"]').first;assert offer.is_visible();supply=offer.get_attribute('data-contract-offer')
  pg.locator('[data-act="contractaccept:'+supply+'"]').click();pg.locator('[data-act="contractguide"]').click();drive(lambda:supply in st()['contracts']['claimed'])
  assert st()['contracts']['claimed']==[cid,supply] and st()['quest']==2
  print(w,locale,'actual supply gathered and delivered to smith',supply,flush=True)
 assert not errs,errs;b.close()
