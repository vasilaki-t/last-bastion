from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import json,sys,os
root=Path(__file__).resolve().parents[1];out=root/'docs';w=int(sys.argv[1]);h=844 if w<500 else 850
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(out)));Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if w<500 else 'en-US',is_mobile=w<500,has_touch=w<500,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',q:'mid'}));const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>raf(t=>{if(!window.__freezeFrames)cb(t)});Math.random=()=>0.425")
 pg.goto(f'http://127.0.0.1:{server.server_port}/index.html');pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__g()&&!!__r3d")
 pg.evaluate('()=>window.__freezeFrames=true')
 proof=pg.evaluate("""()=>{const g=__g(),w=g.w,h=g.heroId,r=__r3d;w.x[h]=32;w.y[h]=20;w.hp[h]=w.maxHp[h]=10000;g.heroMoveTo=null;g.heroMove={dx:0,dy:0};g.holdPosition=true;const boss=g.spawnEnemyAt('storm_regent',38,20);w.speed[boss]=0;w.range[boss]=.01;g.refreshGrid();let mark;for(let i=0;i<350&&!mark;i++){g.step();mark=g.telegraphs().find(x=>x.r===3.6);}if(!mark)throw Error('no real storm regent mark');const ids=[];for(let i=0;i<25;i++){const a=i*6.283185/25;const id=g.spawnEnemyAt('raider',mark.x+Math.cos(a)*mark.r,mark.y+Math.sin(a)*mark.r);w.speed[id]=0;w.range[id]=.01;ids.push(id);}g.refreshGrid();r.target.set(mark.x,0,mark.y);r.camPrev.x=mark.x;r.camPrev.y=mark.y;r.lead.x=0;r.lead.y=0;r.alpha=1;for(let i=0;i<3;i++)r.render(g,0);return {tick:g.tick,mark,actualAlive:ids.filter(i=>w.alive[i]).length,warningCount:r.warns.filter(m=>m.visible).length,hero:[w.x[h],w.y[h]]};}""")
 print('controlled actual engine mark',proof,flush=True);assert proof['actualAlive']==25 and proof['warningCount']>0
 # Pixel deltas isolate warning visibility by toggling actual meshes, not replacing the engine warning.
 result=pg.evaluate("""()=>{const r=__r3d,gl=r.renderer.getContext(),m=r.warns.find(x=>x.visible);let width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;const read=()=>{r.renderer.render(r.scene,r.camera);const p=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};const ring=m.material,edge=m.children[1].material,dr=ring.depthTest,de=edge.depthTest,state=JSON.stringify(__g().telegraphs()),beforeHash=__g().stateHash();const overlay=read();m.visible=false;const no=read();m.visible=true;ring.depthTest=true;edge.depthTest=true;const base=read();ring.depthTest=dr;edge.depthTest=de;const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};return{width,height,baselineWarningPixels:diff(base,no),overlayWarningPixels:diff(overlay,no),changed:diff(base,overlay),depthCurrent:[dr,de],fillDepth:m.children[0].material.depthTest,sameState:state===JSON.stringify(__g().telegraphs())&&beforeHash===__g().stateHash()};}""")
 pg.evaluate("()=>__r3d.renderer.render(__r3d.scene,__r3d.camera)")
 if os.environ.get('QA_SCREENSHOTS'):pg.screenshot(path=str(Path(os.environ['QA_SCREENSHOTS'])/f'outline-{w}.png'))
 assert result['depthCurrent']==[False,False] and result['fillDepth'] and result['sameState'] and result['overlayWarningPixels']>result['baselineWarningPixels'] and result['baselineWarningPixels']>0,result
 print(json.dumps(dict(proof=proof,pixels=result,errors=errs)),flush=True);assert not errs,errs;b.close()
