"""Compare actual Frost texture, world state and rendered screenshots on the baseline/candidate."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json,hashlib,sys,base64,os
w,h=map(int,sys.argv[1:3]);motion=sys.argv[3];raw=Path(sys.argv[4]).read_text();terrain=json.loads(Path(sys.argv[5]).read_text());paths=list(map(Path,sys.argv[6:8]));out=Path(sys.argv[8]);out.mkdir(parents=True,exist_ok=True);results=[]
with sync_playwright() as p:
 for i,path in enumerate(paths):
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,reduced_motion=motion).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
  pg.add_init_script("""window.__tex=null;const put=CanvasRenderingContext2D.prototype.putImageData;CanvasRenderingContext2D.prototype.putImageData=function(im,...a){if(im.width===1300&&im.height===988)window.__tex=new Uint8ClampedArray(im.data);return put.call(this,im,...a)};""")
  t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(path.resolve().as_uri())
  def click(sel):pg.locator(sel).evaluate('(e)=>e.click()')
  click('#forgottenBtn');pg.locator('#marshWorld').wait_for(state='visible');click('#marshWorld [data-panel=regions]');click('#marshWorld [data-act=home]')
  for _ in range(20):
   if pg.evaluate('__marsh().local.hero')=={'x':23,'y':18}:break
   pg.clock.run_for(500)
  click('#marshWorld [data-panel=regions]');assert pg.locator('#marshWorld [data-act=frosttravel]').is_enabled();click('#marshWorld [data-act=frosttravel]');pg.locator('#frostWorld').wait_for(state='visible');pg.clock.run_for(300)
  rgba=pg.evaluate("""grid=>{const a=window.__tex; if(!a)throw Error('no actual texture');let wet=[];const n=26,w=1300;for(let ty=0;ty<grid.length;ty++)for(let tx=0;tx<grid[ty].length;tx++)if(['water','bridge'].includes(grid[ty][tx]))for(let y=ty*n;y<(ty+1)*n;y++)for(let x=tx*n;x<(tx+1)*n;x++){let i=(y*w+x)*4;wet.push(a[i],a[i+1],a[i+2],a[i+3]);}let chunks=[];for(let i=0;i<wet.length;i+=16000)chunks.push(String.fromCharCode(...wet.slice(i,i+16000)));return btoa(chunks.join(''));}""",terrain)
  wet=hashlib.sha256(base64.b64decode(rgba)).hexdigest();pg.screenshot(path=str(out/f'{w}-{motion}-{i}.png'))
  click('#frostGuide');pg.clock.run_for(1650);pg.keyboard.down('ArrowRight');pg.clock.run_for(800);pg.keyboard.up('ArrowRight');click('#frostDodge');pg.clock.run_for(300)
  click('#frostMini');assert pg.locator('#frostPanel').is_visible();pg.screenshot(path=str(out/f'{w}-{motion}-{i}-map.png'));click('#frostPanelClose')
  z=pg.evaluate('__frost()');state=hashlib.sha256(json.dumps(z,sort_keys=True).encode()).hexdigest();results.append((wet,state));assert not errs,errs;print(w,motion,i,wet,state,flush=True);b.close()
assert results[0]==results[1],results
print('PASS actual wet pixels and complete game state identical',flush=True)
