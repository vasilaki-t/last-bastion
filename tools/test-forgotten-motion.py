from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 for w,h in [(393,852),(1280,800)]:
  for reduced in ['no-preference','reduce']:
   b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
   pg=b.new_page(viewport={'width':w,'height':h},reduced_motion=reduced)
   errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));window.motionFrames=[];const raw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(this.canvas.id==='flCanvas'&&img instanceof HTMLCanvasElement&&img.width===1728){window.motionFrames.push([performance.now(),args[0],args[1]]);}return raw.call(this,img,...args);};""");pg.clock.install()
   pg.goto(Path('dist/debug-view.html').resolve().as_uri())
   pg.locator('#forgottenBtn').click();pg.clock.run_for(700)
   old=pg.evaluate("()=>__fl().hero");pg.evaluate("()=>motionFrames=motionFrames.slice(-1)")
   pg.keyboard.down('a');pg.keyboard.up('a');new=pg.evaluate("()=>__fl().hero")
   assert new['x']==old['x']-1 and new['y']==old['y'],(old,new)
   pg.clock.run_for(160);frames=pg.evaluate("()=>motionFrames")
   offsets=list(dict.fromkeys(round(f[1],4) for f in frames))
   if reduced=='reduce':assert len(offsets)==2,(w,reduced,offsets)
   else:assert len(offsets)>=4,(w,reduced,offsets,frames)
   assert offsets==sorted(offsets),(w,reduced,offsets)
   assert pg.evaluate("()=>__fl().hero")==new
   assert not errs,errs
   print(w,reduced,'integer core',old,new,'unique canvas origins',offsets,flush=True)
   b.close()
