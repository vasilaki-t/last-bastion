"""Real canvas instrumentation: minimap terrain remains static, overlays remain live."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));window.__miniCalls={fills:0,clears:0};window.__miniSources=[];const ids=new WeakMap();let serial=0;const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(source,...args){if(this.canvas.id==='flMini'&&source instanceof HTMLCanvasElement&&source.width===this.canvas.width&&source.height===this.canvas.height){if(!ids.has(source))ids.set(source,++serial);__miniSources.push(ids.get(source));}return draw.call(this,source,...args)};for(const [n,k] of [['fillRect','fills'],['clearRect','clears']]){const old=CanvasRenderingContext2D.prototype[n];CanvasRenderingContext2D.prototype[n]=function(...args){if(this.canvas.id==='flMini')window.__miniCalls[k]++;return old.apply(this,args)}}""")
 pg.clock.install();pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#forgottenBtn').click();pg.clock.run_for(300)
 def mini():return pg.locator('#flMini').evaluate('(c)=>c.toDataURL()')
 pg.evaluate('window.__miniCalls={fills:0,clears:0};window.__miniSources=[]');pg.clock.run_for(2700)
 calls=pg.evaluate('window.__miniCalls');assert calls['clears']>=18 and calls['fills']<80*calls['clears'],calls
 sources=pg.evaluate('window.__miniSources');assert len(sources)==calls['clears'] and len(set(sources))==1,sources
 initial_source=sources[-1]
 # Hero travel still moves visible minimap overlay.
 initial=mini();start=pg.evaluate('__fl().hero');pg.locator('#flGuide').click();pg.clock.run_for(2200)
 assert pg.evaluate('__fl().hero')!=start and mini()!=initial
 assert len(set(pg.evaluate('window.__miniSources')))==1
 # Reopening a synthetic valid save with changed gate flags must rebuild terrain.
 st=pg.evaluate('__fl()');pg.locator('#flBack').click()
 pg.evaluate('(s)=>{s.quest=6;s.completed=true;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.claimed.push("secretGate");localStorage.setItem("lb_forgotten_lands_v1",JSON.stringify(s));}',st)
 pg.locator('#forgottenBtn').click();pg.clock.run_for(300);assert pg.evaluate('__fl().completed') and len(pg.evaluate('__fl().mobs'))>len(st['mobs'])
 opened=mini();assert opened!=initial
 gate_source=pg.evaluate('window.__miniSources.at(-1)');assert gate_source!=initial_source
 pg.evaluate('window.__miniSources=[]')
 # Reopening same layout at larger/smaller dimensions should resize canvas normally.
 size=pg.locator('#flMini').evaluate('(c)=>[c.width,c.height]')
 pg.set_viewport_size({'width':1280 if w<500 else 320,'height':800});pg.clock.run_for(300)
 assert pg.locator('#flMini').evaluate('(c)=>[c.width,c.height]')!=size
 resized=pg.evaluate('window.__miniSources');assert resized and len(set(resized))==1 and resized[-1]!=gate_source,resized
 assert not errs,errs
 print(w,h,locale,'minimap draw counts, live hero, Eastwood gate reload, resize pass',calls,flush=True);b.close()
