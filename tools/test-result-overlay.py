"""Actual result UI regression; deterministic game-over event isolates modal stacking."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
html=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/index.html').resolve().as_uri()
with sync_playwright() as p:
 for w,h,m in [(320,568,True),(393,852,True),(844,390,True),(1280,800,False)]:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  c=b.new_context(viewport={'width':w,'height':h},locale='en-US',is_mobile=m,has_touch=m,reduced_motion='reduce')
  pg=c.new_page();pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));")
  pg.goto(html);pg.locator('#heroes [data-h=warrior]').click();pg.wait_for_function("()=>!!__g()")
  if pg.locator('#storyOv').is_visible():pg.locator('#stSkip').click()
  if not pg.locator('#inv').is_visible():pg.locator('#invTog').click()
  assert pg.locator('#inv').is_visible()
  pg.evaluate("()=>{const g=__g();g.step=()=>{g.state='won';g.events.push({t:'gameOver',won:true,wave:g.lastWave});};}")
  pg.wait_for_function("()=>__g().state==='won'&&!document.querySelector('#end').hidden")
  button=pg.locator('#again');button.scroll_into_view_if_needed()
  points=button.evaluate("e=>{const r=e.getBoundingClientRect(),p=[];for(let x of [.15,.5,.85])for(let y of [.2,.5,.8]){const t=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);p.push(t?.closest('#inv,#end,#again')?.id||t?.id)}return p}")
  assert points==['again']*9,(w,h,points)
  rect=button.bounding_box();button.click(position={'x':rect['width']*.85,'y':rect['height']*.5},timeout=3000)
  pg.wait_for_function("()=>document.querySelector('#end').hidden")
  print(w,h,'PASS 9 hit targets and native right-side Main Menu click',flush=True)
  b.close()
