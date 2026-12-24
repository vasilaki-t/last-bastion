"""Actual solo expedition UI starts versioned Archer only on hard and hell."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
url=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/index.html').resolve().as_uri()
with sync_playwright() as p:
 for w,h,locale,difficulty,mana,shield,duration in [(320,568,'ru-RU','hard',36,65,2.5),(1280,800,'en-US','hell',38,80,3),(320,568,'ru-RU','normal',40,None,None)]:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  pg=b.new_page(viewport={'width':w,'height':h},locale=locale,reduced_motion='reduce');errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));");pg.goto(url)
  pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('archer');pg.locator('#realmDifficulty').select_option(difficulty);pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g()?.raidGear&&__g().inPlaza()")
  v=pg.evaluate("()=>{const g=__g();return {kit:g.expedition.archerKit??null,hero:g.heroClassOf(0),e:g.ability('E')}}")
  assert v['hero']=='archer' and v['kit']==(None if shield is None else 1),v
  e=v['e'];assert e['mana'][0]==mana,e
  s=next((x for x in e['effects'] if x['type']=='shield'),None)
  if shield is None:assert s is None
  else:assert s['amount'][0]==shield and s['duration']==duration,s
  assert not errs,errs
  b.close();print(w,locale,difficulty,'PASS actual solo kit',flush=True)
