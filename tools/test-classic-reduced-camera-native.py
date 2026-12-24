from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import sys,threading,functools,json,math
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
asset=Path(sys.argv[1]).resolve();motion=sys.argv[2];fixed=sys.argv[3]=='fixed';speed=int(sys.argv[4])
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':393,'height':700},locale='en-US',is_mobile=True,has_touch=True,reduced_motion=motion);pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.add_init_script("localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',q:'low',smartSpeed:false}));Math.random=()=>0.75;")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.add_init_script('window.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),100);window.cancelAnimationFrame=clearTimeout');pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(origin+'/'+asset.name)
 pg.locator('#diff').select_option('normal');pg.locator('#heroes [data-h=stoneguard]').tap();pg.wait_for_function("()=>!!__g()&&!!__r3d&&document.body.dataset.renderer==='3d'")
 def step(ms=100):pg.clock.run_for(ms)
 def click(sel):pg.locator(sel).tap();step()
 def snap():return pg.evaluate("""()=>{let g=__g(),r=__r3d,h=g.heroId,w=g.w,enemy=w.validTarget(h);return {tick:g.tick,hero:[w.x[h],w.y[h]],draw:[r.sx[h],r.sy[h]],before:[r.ipx[h],r.ipy[h]],alpha:r.alpha,wall:w.hp[g.bastionId],heroHp:w.hp[h],mana:g.mana,cool:g.hero.cd?.Q,cast:g.skillUsage(0).Q.casts,fall:g.battleReview().falls,dodge:g.dodgeCooldown,wave:g.wave,camera:[r.camera.position.x-r.target.x-120,r.camera.position.z-r.target.z-120],shake:r.shakeT,walk:r.walk,amp:r.walkAmp,scene:r.sceneryClock.value,enemy:enemy>=0?{i:enemy,real:[w.x[enemy],w.y[enemy]],draw:[r.sx[enemy],r.sy[enemy]],before:[r.ipx[enemy],r.ipy[enemy]],hp:w.hp[enemy]}:null}}""")
 def until(pred,n=120,ms=100):
  for _ in range(n):
   if pred():return
   step(ms)
  assert pred(),snap()
 step();print('initial',snap(),flush=True)
 cdp=ctx.new_cdp_session(pg);pt={'x':80,'y':520,'id':1}
 assert pg.evaluate('(p)=>document.elementFromPoint(p.x,p.y).id',pt)=='cv'
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+45}]});step(500);walk=snap();cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
 print('walk',walk,flush=True);assert walk['amp']>0 and math.dist(walk['hero'],walk['draw'])<1
 click('#tutLearn');click('#tutStartWave');until(lambda:pg.locator('#tutGoEnemy').is_visible(),200,100);click('#tutGoEnemy')
 until(lambda:pg.evaluate('()=>__g().canCast("Q")&&(!__g().skillTargetRequirement("Q")||__g().skillTargetRequirement("Q").target>=0)'),100,200)
 before=snap();print('before_cast',before,flush=True);pg.locator('#skQ').tap();step(100);after=snap();print('after_cast',after,flush=True)
 assert after['cast']==before['cast']+1 and after['mana']<before['mana'] and after['shake']>0
 residual=math.hypot(*after['camera'])
 print('actual shake residual',motion,residual,flush=True)
 if fixed and motion=='reduce':assert residual<1e-9,after
 else:assert residual>0.001,after
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{motion}-{speed}-cast.png'))
 if speed==4:
  click('#cfg');click('#sgSpd');click('#sgSpd');click('#setClose')
 # Real movement+dash after slam, inspect simulation vs rendered position over actual frames.
 start=snap();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{**pt,'y':pt['y']+45}]});step(200)
 pg.locator('#dodge').tap();samples=[]
 for _ in range(5):
  step(100);samples.append(snap())
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});step(100)
 print('dash',start,samples,flush=True)
 assert samples[-1]['tick']>start['tick'] and any(x['dodge']>0 for x in samples)
 assert all(math.dist(x['draw'],x['hero'])<4 for x in samples)
 pg.screenshot(path=str(asset.parent/f'{asset.stem}-{motion}-{speed}-dash.png'))
 def enemies():return pg.evaluate("()=>{let g=__g(),r=__r3d,w=g.w;return Array.from({length:w.n},(_,i)=>i).filter(i=>w.alive[i]&&w.kind[i]===1).map(i=>({i,tick:g.tick,real:[w.x[i],w.y[i]],draw:[r.sx[i],r.sy[i]],prev:[r.ipx[i],r.ipy[i]],hp:w.hp[i]}))}")
 until(lambda:bool(enemies()),60,100);e0=enemies();step(300);e1=enemies();print('actual enemies',e0[:5],e1[:5],flush=True);assert any(math.dist(x['real'],next((y['real'] for y in e0 if y['i']==x['i']),x['real']))>0 for x in e1)
 assert all(math.dist(x['real'],x['draw'])<4 for x in e1)

 assert not errors,errors;b.close()
