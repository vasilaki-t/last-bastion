from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
w=int(sys.argv[1]);h=768 if w==320 else 852;build=Path(sys.argv[2]);tag=sys.argv[3]; out=build.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_context(viewport={'width':w,'height':h},locale='ru-RU',is_mobile=True,has_touch=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',q:'mid'}));Math.random=()=>0.425")
 pg.goto(build.resolve().as_uri());pg.locator('#defenseBtn').click();pg.locator('#heroes button[data-h="warrior"]').click();pg.wait_for_function("()=>!!__r3d?.classicAmbience&&!!__g()&&!__g().expedition")
 pg.locator('#farmBtn').click();pg.wait_for_function("()=>{let g=__g();return Math.hypot(g.w.x[g.heroId]-g.farm.x,g.w.y[g.heroId]-g.farm.y)<3}",timeout=30000)
 def snap():
  return pg.evaluate("""()=>{let g=__g(),r=__r3d;const h=g.heroId; return {mode:document.body.dataset.renderer,tick:g.tick,hero:{x:g.w.x[h],y:g.w.y[h],hp:g.w.hp[h]},base:g.c.map.bastion,farm:g.farm,entities:Array.from(g.w.alive).reduce((s,n)=>s+(n?1:0),0),gl:getComputedStyle(r.canvas).display,overlay:document.querySelector('canvas.overlay')!==null,hud:Object.fromEntries(['cWave','cTimer','cGold','cBast','cfg','bigMapBtn','farmStatus','farmBtn','heroRetreat','inv','ctl'].map(id=>{let e=document.getElementById(id);if(!e)return[id,null];let q=e.getBoundingClientRect(),s=getComputedStyle(e);return[id,{text:e.innerText,display:s.display,font:s.fontSize,x:q.x,y:q.y,w:q.width,h:q.height,scroll:e.scrollWidth,client:e.clientWidth}]}))}}""")
 pg.screenshot(path=str(out/f'{tag}-{w}-farm3d.png'))
 pg.locator('#cfg').click();s3=snap();pg.locator('#setView [data-v="2d"]').click();s2=snap();pg.locator('#setClose').click();pg.wait_for_timeout(200);pg.screenshot(path=str(out/f'{tag}-{w}-farm2d.png'))
 pg.locator('#cfg').click();s2b=snap();pg.locator('#setView [data-v="3d"]').click();s3b=snap();pg.locator('#setClose').click();pg.wait_for_timeout(200);pg.screenshot(path=str(out/f'{tag}-{w}-return3d.png'))
 for before,after in [(s3,s2),(s2b,s3b)]:
  for key in ['tick','hero','base','farm','entities']:assert before[key]==after[key],(key,before[key],after[key])
 assert s3['mode']=='3d' and s2['mode']=='2d' and s3b['mode']=='3d'
 assert s3['gl']=='block' and s2['gl']=='none' and s3b['gl']=='block'
 assert s3['overlay'] and not s2['overlay'] and s3b['overlay'];assert not errs,errs
 print(json.dumps(dict(w=w,initial=s3,two=s2,second=s2b,back=s3b,errors=errs),ensure_ascii=False))
 b.close()
