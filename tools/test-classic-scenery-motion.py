"""Actual WebGL shader compilation, movement of ornament uniforms, low/reduced mode and renderer map swap."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];reduced=sys.argv[4] if len(sys.argv)>4 else 'no-preference'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900,reduced_motion=reduced).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda msg:errs.append(msg.text) if msg.type=='error' and ('WebGL' in msg.text or 'THREE' in msg.text or 'shader' in msg.text.lower()) else None);pg.set_default_timeout(45000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'3d',q:'high'}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g()?.expedition&&!!__r3d?.classicAmbience")
 def snapshot():return pg.evaluate("""()=>{const r=__r3d,g=r.classicAmbience,f=r.bastion.getObjectByName('flag'),gl=r.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {time:r.sceneryClock.value,visible:g.visible,flames:g.children[0].count,smoke:g.children[1].geometry.attributes.position.count,flagAngle:f.rotation.y,flagTime:f.material.uniforms.uTime.value,gl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),programs:r.renderer.info.programs.length,error:gl.getError()}}""")
 pg.wait_for_timeout(600);a=snapshot();assert a['flames']==7 and a['smoke']==14 and a['programs']>0 and a['error']==0,a
 pg.screenshot(path=f'/tmp/main176-{w}-{reduced}-a.png');pg.wait_for_timeout(650);c=snapshot();pg.screenshot(path=f'/tmp/main176-{w}-{reduced}-b.png')
 if reduced=='reduce':assert not a['visible'] and not c['visible'] and a['time']==c['time']==0 and c['flagAngle']==0,(a,c)
 else:assert a['visible'] and c['visible'] and c['time']>a['time'] and c['flagTime']==c['time'] and a['flagAngle']!=c['flagAngle'],(a,c)
 # Actual renderer setting toggled in a QA-only way (does not alter game logic).
 pg.evaluate("()=>__r3d.setQualityMode('low')");pg.wait_for_timeout(300);assert not snapshot()['visible']
 pg.evaluate("()=>__r3d.setQualityMode('high')");pg.wait_for_timeout(300);assert snapshot()['visible']==(reduced!='reduce')
 # Actual alternate-map scene rebuild uses the existing current map object with changed visual theme only.
 pg.evaluate("()=>{const r=__r3d;window.oldAmbience=r.classicAmbience;r.setMap(r.map,'winter')}");pg.wait_for_timeout(400)
 assert pg.evaluate("()=>__r3d.classicAmbience!==window.oldAmbience&&!__r3d.scene.getObjectById(window.oldAmbience.id)"),'stale scene retained'
 assert snapshot()['error']==0 and not errs,(snapshot(),errs)
 print(w,locale,reduced,'real WebGL',c['gl'],'clock',a['time'],'→',c['time'],'flag',a['flagAngle'],'→',c['flagAngle'],'flames/smoke',c['flames'],c['smoke'],'quality+scene rebuild passed',flush=True);b.close()
