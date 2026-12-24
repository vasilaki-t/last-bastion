import hashlib,json,sys,time
from datetime import datetime,timedelta,timezone
from pathlib import Path
from playwright.sync_api import sync_playwright
w,h=map(int,sys.argv[1:3]);mode=sys.argv[3]
stub="""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));
window.cnt={};for(const n of ['fillRect','strokeRect','drawImage','lineTo','stroke','fill','clearRect','createLinearGradient']){const old=CanvasRenderingContext2D.prototype[n];CanvasRenderingContext2D.prototype[n]=function(...args){const id=this.canvas.id||this.canvas.className;if(id==='flMini'||id==='flMap'||id==='flCanvas'){const q=window.cnt[id]??={};q[n]=(q[n]||0)+1;}return old.apply(this,args)}}"""
with sync_playwright() as p:
 results=[]
 for file in sys.argv[4:6]:
  b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  ctx=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=w<500,has_touch=w<900,reduced_motion=mode)
  pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
  pg.add_init_script(stub);t=datetime(2026,12,24,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(Path(file).resolve().as_uri());pg.evaluate("()=>document.querySelector('#forgottenBtn').click()");pg.clock.run_for(300)
  def mini():return hashlib.sha256(pg.locator('#flMini').evaluate('(c)=>c.toDataURL()').encode()).hexdigest()
  def canvasmap():return hashlib.sha256(pg.locator('#flPanelBody canvas').evaluate('(c)=>c.toDataURL()').encode()).hexdigest()
  pg.evaluate('window.cnt={}')
  t=time.perf_counter();pg.clock.run_for(2700);elapsed=time.perf_counter()-t
  counts=pg.evaluate('window.cnt');
  for _ in range(1000):
   if pg.evaluate('__fl().tick')>=30:break
   pg.clock.run_for(5)
  st=pg.evaluate('()=>__fl()');assert st['tick']==30;initial=mini()
  pg.evaluate("()=>document.querySelector('[data-panel=\"map\"]').click()");pg.clock.run_for(135);big=canvasmap();pg.evaluate("()=>document.querySelector('#flPanelClose').click()")
  pg.evaluate("()=>document.querySelector('#flGuide').click()");pg.clock.run_for(15000)
  moved=pg.evaluate('__fl()');moving=mini()
  assert moved['hero']!=st['hero'] and moved['tick']>st['tick']
  pg.evaluate("()=>document.querySelector('#flBack').click()")
  pg.evaluate('(s)=>{s.quest=3;s.claimed.push("secretGate");localStorage.setItem("lb_forgotten_lands_v1",JSON.stringify(s));}',st)
  pg.evaluate("()=>document.querySelector('#forgottenBtn').click()");pg.clock.run_for(300);opened=mini()
  assert pg.evaluate('__fl().quest')==3
  pg.evaluate("()=>document.querySelector('[data-panel=\"map\"]').click()");pg.clock.run_for(135);bigopen=canvasmap();pg.evaluate("()=>document.querySelector('#flPanelClose').click()")
  pg.evaluate("()=>document.querySelector('#flBack').click()")
  pg.evaluate('(s)=>{s.quest=6;s.completed=true;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.claimed.push("secretGate");localStorage.setItem("lb_forgotten_lands_v1",JSON.stringify(s));}',st)
  pg.evaluate("()=>document.querySelector('#forgottenBtn').click()");pg.clock.run_for(300);east=mini()
  assert pg.evaluate('__fl().completed') and len(pg.evaluate('__fl().mobs'))>len(st['mobs'])
  pg.evaluate("()=>document.querySelector('[data-panel=\"map\"]').click()");pg.clock.run_for(135);eastbig=canvasmap();pg.evaluate("()=>document.querySelector('#flPanelClose').click()")
  pg.set_viewport_size({'width':1280 if w<500 else 320,'height':800});pg.clock.run_for(300);eastrsz=mini()
  assert not errs,errs
  results.append(dict(file=file,counts=counts,elapsed=elapsed,sha=[initial,big,moving,opened,bigopen,east,eastbig,eastrsz],state=st,moved=moved))
  print(file,counts,'wall',round(elapsed,3),'sha',results[-1]['sha'],flush=True);b.close()
 assert results[0]['state']==results[1]['state'] and results[0]['moved']==results[1]['moved']
 assert results[0]['sha']==results[1]['sha'],[r['sha'] for r in results]
 print('PASS identical real minimap/full map pixels and state before/after gate transitions across both builds',w,h,flush=True)
