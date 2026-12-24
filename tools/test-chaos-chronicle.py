from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
base=Path(sys.argv[6]);base.mkdir(parents=True,exist_ok=True);raw=Path(sys.argv[4]).read_text();seed=json.loads(raw)
assert seed['v']==4 and seed['cycle']=='1' and seed['active']['activeRegion']=='chaos' and seed['active']['regions']['chaos']['completed'] and seed['active']['hero']['unlockedSlots']==5 and 'landmarks' not in seed['active']['regions']['chaos']
html=Path(sys.argv[5]).resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 pg.clock.install();pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#chaosWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__chaos()')
 def book():return st()['local']['contracts']
 def nav(panel):pg.locator('#chaosWorld [data-panel='+panel+']').click()
 def act(a):pg.locator('#chaosWorld [data-act="'+a+'"]').click()
 def close():
  if pg.locator('#chaosPanel').is_visible():pg.locator('#chaosPanelClose').click()
 def saved():return json.loads(pg.evaluate("()=>localStorage.getItem('lb_forgotten_world_v2')"))
 nav('journal');chronicle=pg.locator('[data-chaos-chronicle]');assert '0/12' in chronicle.inner_text()
 expected='Летопись осколков' if locale.startswith('ru') else 'Chronicle of fragments';assert expected in chronicle.inner_text()
 pg.screenshot(path=str(base/f'chronicle-{w}-initial.png'))
 act('contracts');first=pg.locator('#chaosWorld [data-act^=contractaccept]').first.get_attribute('data-act');act(first);before=book().copy();assert before['active'] and not before['claimed']
 act('contractguide');assert pg.locator('#chaosPanel').is_hidden();pg.clock.run_for(300)
 contract_title=pg.locator('#chaosQuestTitle').inner_text();assert contract_title
 nav('journal');next=pg.locator('#chaosWorld [data-act^=landmark]').first.get_attribute('data-act');assert next=='landmark:chaos:landmark:shatteredCamp'
 act(next);assert pg.locator('#chaosPanel').is_hidden();pg.clock.run_for(300);after_title=pg.locator('#chaosQuestTitle').inner_text();assert after_title!=contract_title,(contract_title,after_title)
 for i in range(70):
  if len(st()['local']['landmarks'])>=2:break
  if st()['hero']['hp']<55 and st()['hero']['pots']>0 and pg.locator('#chaosPotion').is_enabled():pg.locator('#chaosPotion').click()
  pg.clock.run_for(1200)
 actual=st()['local']['landmarks'];assert len(actual)>=2,actual;assert book()==before,(book(),before)
 nav('journal');assert expected in chronicle.inner_text();assert f'{len(actual)}/12' in chronicle.inner_text();assert pg.locator('[data-chaos-landmark]').count()==len(actual)
 pg.locator('[data-chaos-chronicle]').scroll_into_view_if_needed();pg.screenshot(path=str(base/f'chronicle-{w}-discovered.png'))
 close();pg.locator('#chaosBack').click();world=saved();assert world['v']==4 and world['cycle']=='1' and world['history']==seed['history'];assert world['active']['regions']['chaos']['contracts']==before;assert world['active']['regions']['chaos']['landmarks']==actual;assert world['active']['hero']['unlockedSlots']==5;assert world['active']['regions']['chaos']['stage']==5
 pg.locator('#forgottenBtn').click();pg.clock.run_for(1600);pg.locator('#chaosWorld').wait_for(state='visible');assert book()==before;assert st()['local']['landmarks']==actual
 nav('journal');assert f'{len(actual)}/12' in chronicle.inner_text();assert not errs,errs
 print(json.dumps({'viewport':[w,h],'locale':locale,'oldV4Cycle':seed['cycle'],'revision':world['revision'],'contract':before['active']['id'],'contractTrackTitle':contract_title,'landmarkTrackTitle':after_title,'landmarks':actual,'slots':world['active']['hero']['unlockedSlots'],'historyPreserved':True,'contractPreserved':True,'errors':errs},ensure_ascii=False));b.close()
