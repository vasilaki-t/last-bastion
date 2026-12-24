"""Actual Green and Chaos gear/HUD. No save writes on inspection; charge changes only through actual combat."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import json,sys,os,math,re,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w,h=int(sys.argv[1]),int(sys.argv[2]);region=sys.argv[3];raw=Path(sys.argv[4]).read_text();seed=json.loads(raw);key='lb_forgotten_lands_v1' if region=='fl' else 'lb_forgotten_world_v2';asset=Path(sys.argv[5]).resolve();ru=w<500
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();html=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if ru else 'en-US',is_mobile=ru,has_touch=ru,reduced_motion='reduce').new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=(cb)=>setTimeout(()=>cb(performance.now()),135);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#'+region+'World').wait_for(state='visible')
 def snap():return pg.evaluate('()=>__'+region+'()')
 def hero():return snap() if region=='fl' else snap()['hero']
 def local():return snap() if region=='fl' else snap()['local']
 def rawsave():return pg.evaluate("()=>['lb_forgotten_lands_v1','lb_forgotten_world_v2','lb_forgotten_world_v2_backup'].map(k=>localStorage.getItem(k))")
 def nav(n):pg.locator('#'+region+'World [data-panel='+n+']').click()
 def close():pg.locator('#'+region+'PanelClose').click()
 def act(s):pg.locator('#'+region+'World [data-act="'+s+'"]').click()
 def card(id):return pg.locator('#'+region+'World [data-weapon-guide='+id+']')
 def hud():return pg.locator('#'+region+'WeaponsHud button')
 power={'sword':(7,'physical'),'axe':(12,'physical'),'hammer':(16,'crush'),'staff':(10,'magic'),'hook':(6,'physical')}
 cycle=seed.get('cycle','0');n=min(int(cycle),1000);factor=1/(1+.45*n/(n+6))
 def verify_cards():
  hh=hero()
  for id in hh['owned']:
   q=card(id);progress=q.locator('[data-weapon-progress='+id+']');phase=(hh.get('weaponCrit') or {}).get(id,0);charged=phase==4 and hh['stats']['critDamage']>0
   assert progress.get_attribute('data-weapon-phase')==str(phase) and progress.get_attribute('data-crit-charged')==str(charged).lower(),(region,id,phase,progress.inner_text())
   if charged:assert ('Следующий удар усилен' if ru else 'Next hit empowered') in progress.inner_text()
   slot=hh['slots'].index(id) if id in hh['slots'] else -1
   if slot>=0:
    cd=hh['weaponCd'][slot];assert ('Слот ' if ru else 'Slot ')+str(slot+1) in progress.inner_text()
    if cd:assert f'{cd*.135:.2f}' in progress.inner_text()
    assert hud().nth(slot).get_attribute('data-crit-charged')==str(charged).lower()
   base,stat=power[id];level=1+math.floor(math.sqrt(hh['xp']/35));normal=(base+(hh['weaponLevels'][id]-1)*4+hh['stats'][stat]*1.25+level)*factor;fifth=normal+hh['stats']['critDamage']*.75*factor
   detail=q.locator('small').first.inner_text();values=[float(v) for v in re.findall(r'\d+\.\d+',detail)];assert abs(values[0]-normal)<=.011 and abs(values[1]-fifth)<=.011,(id,values,normal,fifth)
   assert ('до защиты цели' if ru else 'before target defenses') in detail
  assert pg.locator('#'+region+'PanelBody').evaluate('(e)=>e.scrollWidth===e.clientWidth')
 # Legacy phase absent: inspect all real cards without creating counters or changing bytes.
 pg.locator('#'+region+'Pause').click();before=snap();saved=rawsave();assert hud().count()==5
 hud().first.click();assert pg.locator('#'+region+'Panel').is_visible();verify_cards();assert snap()==before and rawsave()==saved
 card('sword').scroll_into_view_if_needed();pg.screenshot(path=f'/tmp/weapon224-{region}-{w}-gear-after.png');close();assert snap()==before and rawsave()==saved
 pg.locator('#'+region+'Pause').click()
 # Real combat creates/advances phases; never set phases/HP/coordinates directly.
 if region=='fl':
  nav('journal');act('contracts')
  if not hero()['contracts']['active']:pg.locator('[data-act^="contractaccept:"]').first.click()
  act('contractguide')
 else:pg.locator('#chaosAttack').click()
 charged=None
 for i in range(900):
  pg.clock.run_for(135)
  hh=hero();c=hh.get('weaponCrit') or {}
  if any(c.get(id)==4 for id in hh['slots'] if id):
   charged=next(id for id in hh['slots'] if id and c.get(id)==4);break
  if i%35==0:
   if region=='fl':pg.locator('#flGuide').click()
   else:pg.locator('#chaosAttack').click()
  if hh['hp']<70 and hh['pots'] and pg.locator('#'+region+'Potion').is_enabled():pg.locator('#'+region+'Potion').click()
 assert charged,('no real charged weapon',hero().get('weaponCrit'),local()['hero'])
 pg.locator('#'+region+'Pause').click();hh=hero();phase_snapshot=snap();saved=rawsave()
 assert hh['weaponCrit'][charged]==4 and hud().nth(hh['slots'].index(charged)).get_attribute('data-crit-charged')=='true'
 assert ('Следующий удар усилен' if ru else 'Next hit empowered') in hud().nth(hh['slots'].index(charged)).get_attribute('aria-label')
 pg.screenshot(path=f'/tmp/weapon224-{region}-{w}-charged-hud.png')
 hud().nth(hh['slots'].index(charged)).click();verify_cards();assert snap()==phase_snapshot and rawsave()==saved
 card(charged).scroll_into_view_if_needed();pg.screenshot(path=f'/tmp/weapon224-{region}-{w}-charged-gear.png')
 if region=='fl':
  # Real second-slot unequip/re-equip, phase belongs to weapon and survives the swap.
  old=hero()['weaponCrit'].copy();slot=pg.locator('[data-slot="1"]');wid=slot.input_value();assert wid
  slot.select_option('');assert hero()['slots'][1] is None and hero()['weaponCrit']==old
  pg.locator('[data-slot="1"]').select_option(wid);assert hero()['slots'][1]==wid and hero()['weaponCrit']==old
  verify_cards()
 else:
  # Existing full five-slot equipment remains selected; no illegal duplicate action enabled.
  for id in hh['slots']:
   assert pg.locator('#chaosWorld [data-act^="equip:"][data-act$=":'+id+'"]').count()==5
   assert all(pg.locator('#chaosWorld [data-act^="equip:"][data-act$=":'+id+'"]').nth(i).is_disabled() for i in range(5))
 close();assert not errors,errors
 print(region,w,'PASS legacy absence read-only, current true charge from actual combat, actual cycle-scaled damage, cooldown, quick gear, no write on inspection, existing slot controls',charged,flush=True);b.close()
