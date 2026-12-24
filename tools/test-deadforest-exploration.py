"""Real browser exploration/chronicle from naturally completed previous DF save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5] if len(sys.argv)>5 else 'dist/debug-view.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")");pg.clock.install()
 pg.goto(html);pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 def st():return pg.evaluate('()=>__df()')
 assert st()['local']['stage']==5 and st()['local']['completed']
 assert st()['local']['landmarks']==[] # legacy local state has no discovery history
 prior=st()['local']['claimed'][:]
 pg.locator('#dfWorld [data-panel=journal]').click()
 assert '✓' in pg.locator('#dfPanel').inner_text() and ('Задания' if locale.startswith('ru') else 'Quests') in pg.locator('#dfPanel').inner_text()
 assert '○' not in pg.locator('#dfPanel').inner_text()
 pg.locator('#dfPanelClose').click()
 def travel(x,y,landmark):
  pg.locator('#dfWorld [data-panel=map]').click()
  canvas=pg.locator('#dfMapCanvas')
  xy=canvas.evaluate('''(c,p)=>{let r=c.getBoundingClientRect(),s=getComputedStyle(c),L=parseFloat(s.borderLeftWidth),T=parseFloat(s.borderTopWidth),R=parseFloat(s.borderRightWidth),B=parseFloat(s.borderBottomWidth),sx=Math.min(c.width/48,c.height/34),dx=(c.width-48*sx)/2,dy=(c.height-34*sx)/2;return {x:r.left+L+((p[0]+.5)*sx+dx)*(r.width-L-R)/c.width,y:r.top+T+((p[1]+.5)*sx+dy)*(r.height-T-B)/c.height}}''',[x,y])
  pg.mouse.click(xy['x'],xy['y']);assert pg.locator('#dfPanel').is_hidden()
  for i in range(180):
   pg.clock.run_for(1000)
   if landmark in st()['local']['landmarks']:break
  else:raise AssertionError((landmark,st()['local']['hero']))
 for x,y,id in [(8,10,'westBridge'),(24,11,'centerBridge'),(38,13,'eastBridge')]:
  travel(x,y,'deadforest:landmark:'+id)
 assert st()['local']['claimed']==prior and st()['local']['stage']==5
 pg.locator('#dfWorld [data-panel=regions]').click()
 assert pg.locator('[data-df-seal]').count()==1 and pg.locator('[data-df-landmark]').count()==len(st()['local']['landmarks'])
 pg.screenshot(path=f'dist/qa186/root-{w}-chronicle.png')
 before=st()['local']['landmarks'][:]
 pg.locator('#dfPanelClose').click();pg.locator('#dfBack').click();pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
 assert st()['local']['landmarks']==before and st()['local']['claimed']==prior
 assert not errors,errors
 print(w,locale,'real map clicks / 3 bridge discoveries / cosmetic seal / old save / reload passed',before)
 b.close()
