"""Mobile guide geometry and real input regression.
Run after building docs/index.html; requires Python playwright and Chromium.
Examples: CHROMIUM_PATH=/path/to/chromium python tools/test-mobile-guide.py 393 852
Also run 320 568 and 844 390 for compact portrait and landscape.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys
w,h=map(int,sys.argv[1:3])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=True,has_touch=True).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(10000);pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('alchemist');pg.locator('#realmDifficulty').select_option('easy');pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g() && !document.querySelector('#tut').hidden && !document.querySelector('#holdPosition').hidden")
 def check(label):
  data=pg.evaluate('''()=>{const ids=['tut','holdPosition','dodge','skills','heroPanel','inv'];const box=id=>{let e=document.getElementById(id),r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,visible:!!(r.width&&r.height&&getComputedStyle(e).display!=='none'),hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.id??null}};return Object.fromEntries(ids.map(id=>[id,box(id)]))}''')
  r=data['tut']
  for k in ['holdPosition','dodge','skills']:
   v=data[k];assert not (r['x']<v['x']+v['w'] and r['x']+r['w']>v['x'] and r['y']<v['y']+v['h'] and r['y']+r['h']>v['y']), (label,k,data)
  assert data['holdPosition']['hit']=='holdPosition' and data['dodge']['hit']=='dodge',data
  pg.locator('#tutSkip').scroll_into_view_if_needed()
  assert pg.evaluate("()=>{let b=document.querySelector('#tutSkip'),r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b}"),data
  print(w,h,label,'no overlaps, all buttons reachable',data,flush=True)
  pg.screenshot(path=f'dist/mobile-guide-{w}-{label}.png')
 check('closed')
 pg.locator('#holdPosition').click();pg.wait_for_function("()=>document.querySelector('#holdPosition').getAttribute('aria-pressed')==='true'")
 pg.locator('#invTog').click();pg.wait_for_function("()=>!document.body.classList.contains('noInv')")
 check('open')
 pg.locator('#tutSkip').click();pg.wait_for_function("()=>document.querySelector('#tut').hidden")
 assert not errs,errs;print('actual hold + skip worked',flush=True);b.close()
