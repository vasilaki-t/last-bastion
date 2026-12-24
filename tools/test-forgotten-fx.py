"""Actual wolf combat then pause: verify animated FX overlay independently of terrain."""
from pathlib import Path
import os,shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
 for w,h in [(393,852),(1280,800)]:
  for reduced in ['no-preference','reduce']:
   b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or ('/tmp/chromium' if Path('/tmp/chromium').exists() else shutil.which('chromium')),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
   pg=b.new_page(viewport={'width':w,'height':h},reduced_motion=reduced)
   errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));
window.fxLog={text:[],rings:0,fx:0,world:0};
const pt=CanvasRenderingContext2D.prototype;
const a=pt.fillText,e=pt.ellipse,c=pt.clearRect;
pt.fillText=function(text,x,y,...rest){if(this.canvas.id==='flFx')fxLog.text.push([text,x,y,this.globalAlpha]);return a.call(this,text,x,y,...rest)};
pt.ellipse=function(...args){if(this.canvas.id==='flFx')fxLog.rings++;return e.apply(this,args)};
pt.clearRect=function(...args){if(this.canvas.id==='flFx')fxLog.fx++;if(this.canvas.id==='flCanvas')fxLog.world++;return c.apply(this,args)};""")
   pg.clock.install();pg.goto(Path('dist/debug-view.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(700)
   assert pg.locator('#flFx').evaluate("(n)=>getComputedStyle(n).pointerEvents==='none' && n.getAttribute('aria-hidden')==='true'")
   pg.locator('#flGuide').click()
   for i in range(1000):
    pg.clock.run_for(30)
    if pg.evaluate("()=>fxLog.text.length>0"):break
   assert pg.evaluate("()=>fxLog.text.length>0"),'no actual hit'
   pg.locator('#flPause').click()
   rings=pg.evaluate('()=>fxLog.rings')
   assert (rings==0)==(reduced=='reduce'),(w,reduced,rings)
   pg.clock.run_for(170);pg.evaluate('()=>fxLog={text:[],rings:0,fx:0,world:0}')
   pg.clock.run_for(460);log=pg.evaluate('()=>fxLog');assert log['text']
   groups={}
   for text,x,y,alpha in log['text']:groups.setdefault((text,round(x,2)) if reduced=='reduce' else text,[]).append((y,alpha))
   coords={round(y,2) for y,_ in max(groups.values(),key=len)};alphas={round(t[3],2) for t in log['text']}
   if reduced=='reduce': assert all(len({round(y,2) for y,_ in group})==1 for group in groups.values()) and alphas=={1},(w,reduced,coords,alphas)
   else: assert len(coords)>=4 and len(alphas)>=3 and log['fx']>log['world']*1.5,(w,reduced,len(coords),alphas,log)
   pg.clock.run_for(1200);pg.evaluate('()=>fxLog={text:[],rings:0,fx:0,world:0}');pg.clock.run_for(500)
   assert pg.evaluate('()=>fxLog.fx===0 && fxLog.text.length===0'),'idle FX canvas repainted'
   assert not errs,errs
   print(w,reduced,'real HP hit; positions',len(coords),'alpha',len(alphas),'FX/world paints',log['fx'],log['world'],'impact rings',rings,flush=True)
   b.close()
