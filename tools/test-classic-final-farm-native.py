from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 for hero,tier,size in [('mage','normal',(320,568)),('warrior','easy',(1280,800))]:
  raw=(ROOT/'research'/f'{hero}-{tier}-final-save.json').read_text()
  c=b.new_context(viewport={'width':size[0],'height':size[1]},locale='ru-RU',is_mobile=size[0]<500,has_touch=size[0]<500);pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.set_default_timeout(60000)
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));localStorage.setItem('lb_run_v1',"+json.dumps(raw)+");")
  pg.goto((ROOT/'live240.html').as_uri());pg.locator('#resumeGo').click()
  pg.wait_for_function("()=>__g()?.finalBossTotal===4&&__g().finalBossMarkers().every(m=>m.alive)&&__g().farmLocked&&__g().farmHome.size===0")
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  if pg.locator('#pauseOv').is_visible():pg.locator('#pauseOv').click()
  pg.wait_for_function("()=>document.querySelector('#farmBtn').hidden&&document.querySelector('#farmWatch').hidden")
  pg.locator('#bigMapBtn').click()
  assert 'закрыта' in pg.locator('#legendFarm').inner_text().lower()
  assert pg.locator('#bigMapLanes').is_hidden()
  pos=pg.evaluate("()=>{const g=__g(),mm=document.querySelector('#mm'),r=mm.getBoundingClientRect();return {x:(g.farm.x/g.c.map.size+.5)*r.width,y:(g.farm.y/g.c.map.size+.5)*r.height}}")
  pg.locator('#mm').click(position=pos)
  pg.wait_for_function("()=>document.querySelector('#bigMapHint').textContent.includes('Ферма закрыта')")
  assert pg.locator('#bigMapShade').is_visible()
  assert pg.evaluate("()=>__g().farmLocked&&__g().farmHome.size===0&&__g().finalBossTotal===4")
  pg.screenshot(path=str(ROOT/'research'/f'{hero}-{tier}-native-final-map.png'))
  assert not err,err;c.close();print(f'{hero} {tier} {size}: genuine natural wave50 save replay, four bosses, farm hidden & map tap rejected, lane TP hidden',flush=True)
 b.close()
