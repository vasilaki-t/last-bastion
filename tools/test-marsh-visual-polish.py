"""Actual Marsh native rendering before/after: tree variation, linked planks, exact state."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timedelta,timezone
import hashlib,json,os,sys
base=Path(sys.argv[1]);candidate=Path(sys.argv[2]);data=json.loads(Path(sys.argv[3]).read_text());assert data['activeRegion']=='crystal' and data['regions']['crystal']['completed'];data['regions']['crystal']['hero']={'x':23,'y':18};seed=json.dumps(data,separators=(',',':'))
with sync_playwright() as p:
 for w,h in [(320,568),(1280,800)]:
  for reduced in ['no-preference','reduce']:
   expect=None
   for file in [base,candidate]:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-gpu','--disable-webgl','--no-zygote','--single-process'])
    pg=b.new_page(viewport={'width':w,'height':h},locale='en-US',reduced_motion=reduced);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(seed)+");")
    pg.add_init_script("""window.polish={flip:0,beam:0};const p=CanvasRenderingContext2D.prototype,s=p.scale,f=p.fillRect;p.scale=function(x,y){if(this.canvas.id==='marshCanvas'&&x===-1&&y===1)polish.flip++;return s.call(this,x,y)};p.fillRect=function(...a){if(this.canvas.id==='marshCanvas'&&this.fillStyle==='#523a2a')polish.beam++;return f.apply(this,a)};""")
    t=datetime(2026,12,24,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto(file.resolve().as_uri())
    click=lambda sel:pg.evaluate("(s)=>document.querySelector(s).click()",sel);click('#forgottenBtn');pg.clock.run_for(350);assert pg.locator('#cmWorld').is_visible();click('#cmWorld [data-panel=regions]');click('#cmWorld [data-act=marshtravel]');pg.clock.run_for(350);assert pg.locator('#marshWorld').is_visible()
    pg.screenshot(path=f'/tmp/marsh-visual-{w}-{reduced}-{file==candidate}.png')
    pg.keyboard.down('a');pg.clock.run_for(800);pg.keyboard.up('a');pg.clock.run_for(500);click('#marshDodge');pg.clock.run_for(900)
    snap=pg.evaluate('()=>__marsh()');counts=pg.evaluate('()=>polish')
    if file==base:expect=snap;assert counts=={'flip':0,'beam':0},counts
    else:assert snap==expect and counts['flip']>0 and counts['beam']>0,(snap['local']['hero'],expect['local']['hero'],counts)
    assert not errs,errs
    print(w,reduced,file==candidate,'paint',counts,'state',hashlib.sha256(json.dumps(snap,sort_keys=True).encode()).hexdigest(),flush=True);b.close()
