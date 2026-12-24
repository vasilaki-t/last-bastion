"""Actual native Forgotten Lands legacy backup recovery, same initial earned save and strict no-write refusal."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
raw=Path(sys.argv[1]).read_text();html=Path(sys.argv[2] if len(sys.argv)>2 else 'docs/index.html').resolve().as_uri()
seed=json.loads(raw);assert seed['completed'] and seed['quest']==6 and seed['unlockedSlots']==2 and seed['xp']>0
keys=['lb_forgotten_lands_v1','lb_forgotten_lands_v1_backup','lb_forgotten_world_v2','lb_forgotten_world_v2_backup'];P,B,W,WB=keys
with sync_playwright() as p:
 def case(name,rows,expect,unavailable=False,conflict=False,travel=False):
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  c=b.new_context(viewport={'width':320,'height':568},locale='ru-RU',is_mobile=True,has_touch=True,reduced_motion='reduce');pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(15000)
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_mute','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('qa_seeded')){const rows="+json.dumps(rows)+";for(const [k,v] of Object.entries(rows))localStorage.setItem(k,v);localStorage.setItem('qa_seeded','1');}window.qaWrites=[];const get=Storage.prototype.getItem,set=Storage.prototype.setItem;window.qaRead=k=>get.call(localStorage,k);Storage.prototype.setItem=function(k,v){if(k.startsWith('lb_forgotten'))qaWrites.push([k,String(v)]);return set.call(this,k,v);};"+("Storage.prototype.getItem=function(k){if(k==='lb_forgotten_world_v2')throw Error('unavailable test');return get.call(this,k);};" if unavailable else ""))
  pg.clock.install();pg.goto(html);pg.locator('#forgottenBtn').click()
  if expect=='resume':
   pg.locator('#flWorld').wait_for(state='visible');state=pg.evaluate('()=>__fl()');assert state['completed'] and state['quest']==6 and state['unlockedSlots']==2 and state['xp']==seed['xp'],state
   if conflict:
    pg.evaluate('(k)=>localStorage.setItem(k,"new writer")',B);pg.clock.run_for(4000);assert pg.evaluate('(k)=>qaRead(k)',P)==None;assert pg.evaluate('(k)=>qaRead(k)',B)=='new writer';assert 'другой вкладке' in pg.locator('#flAlert').inner_text().lower()
   else:
    pg.clock.run_for(4000)
    for k in (P,B):
     got=json.loads(pg.evaluate('(k)=>qaRead(k)',k));assert got['completed'] and got['quest']==6 and got['unlockedSlots']==2 and got['xp']>=seed['xp'] and got['gold']>=seed['gold'],(k,got)
    pg.locator('#flBack').click();pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible');assert pg.evaluate('()=>__fl().quest')==6 and pg.evaluate('()=>__fl().unlockedSlots')==2
    if travel:
     pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresthome]').click()
     for _ in range(90):
      pg.clock.run_for(1500)
      if pg.evaluate('()=>__fl().hero')=={'x':23,'y':18}:break
     pg.locator('#flWorld [data-panel=regions]').click();pg.locator('#flWorld [data-act=foresttravel]').click();pg.locator('#dfWorld').wait_for(state='visible');assert json.loads(pg.evaluate('(k)=>qaRead(k)',W))['activeRegion']=='deadforest';assert json.loads(pg.evaluate('(k)=>qaRead(k)',B))['completed']
  else:
   pg.clock.run_for(3500);assert not pg.locator('#flWorld').is_visible();assert pg.evaluate('()=>__fl()') is None
   assert not pg.evaluate('()=>qaWrites'),pg.evaluate('()=>qaWrites')
   for k in keys:assert pg.evaluate('(k)=>qaRead(k)',k)==rows.get(k)
  assert not errs,errs;print(name,'PASS',flush=True);b.close()
 case('backup-only and actual migration', {B:raw},'resume',travel=True)
 case('corrupt primary with valid backup',{P:'bad',B:raw},'resume')
 case('empty primary with valid backup',{P:'',B:raw},'resume')
 case('corrupt both',{P:'bad',B:'bad backup'},'refuse')
 case('unavailable opener',{B:raw},'refuse',unavailable=True)
 case('invalid v2 must not resurrect legacy',{W:'bad',B:raw},'refuse')
 case('backup changed in stale session',{B:raw},'resume',conflict=True)
