"""Observe world-space enemy art positions in actual combat and compare full core state."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timedelta,timezone
import hashlib,json,os,sys

base=Path(sys.argv[1]) if len(sys.argv)>1 else Path('docs/index.html')
candidate=Path(sys.argv[2]) if len(sys.argv)>2 else Path('dist/debug-view.html')
with sync_playwright() as p:
 for w,h in [(393,852),(1280,800)]:
  expected=None
  for file,reduced in [(base,'no-preference'),(candidate,'no-preference'),(candidate,'reduce')]:
   b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
   pg=b.new_page(viewport={'width':w,'height':h},reduced_motion=reduced,locale='en-US')
   errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));
window.mobSamples=[];let projection=null;const pt=CanvasRenderingContext2D.prototype,oldDraw=pt.drawImage,oldText=pt.fillText;
pt.drawImage=function(img,...args){if(this.canvas.id==='flCanvas'&&img instanceof HTMLCanvasElement&&img.width===58*36&&img.height===34*36&&args.length===4)projection=[args[0],args[1],args[2]/58,args[3]/34];return oldDraw.call(this,img,...args)};
pt.fillText=function(text,x,y,...args){if(this.canvas.id==='flCanvas'&&projection&&(text==='Wolf'||text==='Волк')){const [ox,oy,z,zh]=projection;mobSamples.push([(x-ox)/z-.5,(y+z*.84-oy)/zh-.5]);}return oldText.call(this,text,x,y,...args)};""")
   t=datetime(2026,12,24,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(file.resolve().as_uri())
   pg.evaluate("()=>document.querySelector('#forgottenBtn').click()");pg.clock.run_for(700)
   pg.evaluate("()=>document.querySelector('#flGuide').click()");pg.clock.run_for(15000)
   data=pg.evaluate("()=>__fl()");samples=pg.evaluate("()=>mobSamples");assert samples and data['kills']['wolf']>0,(data['hero'],data['kills'])
   fractional=[q for q in samples if any(abs(x-round(x))>0.0001 for x in q)]
   # Cardinal interpolation: no intermediate point can drift diagonally across a corner.
   assert all(any(abs(x-round(x))<=0.0001 for x in q) for q in fractional),fractional[:10]
   if file==base or reduced=='reduce':assert not fractional,(file,reduced,fractional[:5])
   else:assert len(fractional)>=3,(file,len(samples),fractional)
   if expected is None:expected=data
   else:assert data==expected,(file,reduced,data['tick'],expected['tick'],data['hero'],expected['hero'])
   assert not errs,errs
   digest=hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
   print(w,file,reduced,'samples',len(samples),'fractional',len(fractional),'state',digest,'tick',data['tick'],flush=True);b.close()
