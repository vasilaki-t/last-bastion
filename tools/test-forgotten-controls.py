from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<900)
 pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))");pg.clock.install()
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(700)
 def st():return pg.evaluate("()=>__fl()")
 r=pg.locator('#flCanvas').bounding_box();ctl=pg.locator('#flControls').bounding_box();dpad=pg.locator('#flDpad').bounding_box();actions=pg.locator('#flActions').bounding_box()
 assert r['height']>180 and dpad['x']<w*.30 and actions['x']>w*.4,(r,ctl,dpad,actions)
 pg.screenshot(path=f'/tmp/fl165-{w}-initial.png')
 session=ctx.new_cdp_session(pg)
 def touch(t,pts):session.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i,'radiusX':2,'radiusY':2,'force':1} for i,x,y in pts]})
 # Real floating world stick; not the fixed Dpad. Lower left drags west.
 x=r['x']+r['width']*.26;y=r['y']+r['height']*.53
 before=st()['hero'];touch('touchStart',[(1,x,y)]);touch('touchMove',[(1,x-42,y)]);pg.clock.run_for(900)
 assert pg.locator('#flFloatingJoy').is_visible();mid=st()['hero'];assert mid['x']<before['x'],(before,mid)
 pg.screenshot(path=f'/tmp/fl165-{w}-floating.png');touch('touchEnd',[]);pg.clock.run_for(900)
 assert st()['hero']==mid and pg.locator('#flFloatingJoy').is_hidden(),(mid,st()['hero'])
 # Two fingers zoom but do not route/move. Real input events; no direct game writes.
 x1=r['x']+r['width']*.30;x2=r['x']+r['width']*.68;yy=r['y']+r['height']*.35
 before=st()['hero'];touch('touchStart',[(1,x1,yy),(2,x2,yy)]);touch('touchMove',[(1,x1-24,yy),(2,x2+24,yy)]);pg.clock.run_for(350);touch('touchEnd',[]);pg.clock.run_for(500)
 assert st()['hero']==before and pg.locator('#flFloatingJoy').is_hidden()
 # A short real touch still creates a map destination, unlike a drag or pinch.
 x=r['x']+r['width']/2;y=r['y']+r['height']/2+min(44,r['height']*.14)
 touch('touchStart',[(1,x,y)]);touch('touchEnd',[]);pg.clock.run_for(1200)
 assert st()['hero']!=before,(before,st()['hero'])
 # Held keyboard movement real (works without OS repeat); then a saved collision-checked dash.
 pg.keyboard.down('d');pg.clock.run_for(950);pg.keyboard.up('d');before=st()['hero'];pg.locator('#flDodge').click();after=st()['hero']
 assert after['x']>before['x'] and st()['dodgeCd']>0,(before,after,st()['dodgeCd']);assert pg.locator('#flDodge').is_disabled()
 pg.clock.run_for(1800);assert st()['dodgeCd']==0
 # Stop cancels guide routing but not combat/clock.
 pg.locator('#flGuide').click();pg.clock.run_for(250);pg.locator('#flHold').click();before=st()['hero'];pg.clock.run_for(800);assert st()['hero']==before and pg.locator('#flHold').get_attribute('aria-pressed')=='true'
 pg.locator('#flGuide').click();pg.clock.run_for(160);assert pg.locator('#flHold').get_attribute('aria-pressed')=='false'
 # Reach actual enemies and select attack control; full quests are separately regression-tested.
 for _ in range(22):
  pg.clock.run_for(700)
  if pg.locator('#flAttack').is_enabled():break
 assert pg.locator('#flAttack').is_enabled(),st()['hero'];pg.locator('#flAttack').click()
 for _ in range(24):
  pg.clock.run_for(700)
  if st()['kills']['wolf']>0:break
 assert st()['kills']['wolf']>0,st()['hero'];pg.screenshot(path=f'/tmp/fl165-{w}-battle.png')
 pg.locator('[data-panel="map"]').click();assert pg.locator('#flPanelBody canvas').is_visible();pg.locator('#flPanelClose').click()
 assert not errs,errs
 print(w,lang,'native touch floating drag/release, pinch, held keys, dash cooldown, hold, attack, map; wolf kill',st()['kills']['wolf'],flush=True);b.close()
