from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(25000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g()?.expedition&&!__g().autoRepair&&__g().atShop('bastion',true)")
 result=pg.evaluate("""()=>{window.dispatchEvent(new Event('pagehide'));const before=JSON.parse(localStorage.getItem('lb_expedition_run_v1'));document.querySelector('#repairQuick').click();window.dispatchEvent(new Event('pagehide'));const after=JSON.parse(localStorage.getItem('lb_expedition_run_v1'));return {before:before.tick,after:after.tick,prev:before.cmds.length,count:after.cmds.length,last:after.cmds.at(-1)}}""")
 assert result['before']==result['after'] and result['count']==result['prev']+1 and result['last'][1]=={'t':'autoRepair','on':True},result
 pg.reload();pg.locator('#realmBtn').click();pg.locator('#realmResume').click();pg.locator('#pauseOv').wait_for(state='visible');pg.locator('#pauseOv').click();pg.wait_for_function("()=>!!__g()?.expedition&&__g().autoRepair")
 # All movements and purchases below are actual recorded game commands.
 pg.evaluate("()=>{const g=__g();g.push({t:'buy',item:'scroll_return',plaza:true});g.push({t:'moveTo',x:20,y:0});}")
 pg.wait_for_function("()=>__g().canReturnScroll()")
 pg.locator('#returnScroll').wait_for(state='visible')
 result=pg.evaluate("""()=>{window.dispatchEvent(new Event('pagehide'));const before=JSON.parse(localStorage.getItem('lb_expedition_run_v1'));document.querySelector('#returnScroll').click();window.dispatchEvent(new Event('pagehide'));const after=JSON.parse(localStorage.getItem('lb_expedition_run_v1'));return {before:before.tick,after:after.tick,prev:before.cmds.length,count:after.cmds.length,last:after.cmds.at(-1)}}""")
 assert result['before']==result['after'] and result['count']==result['prev']+1 and result['last'][1]['t']=='returnScroll',result
 pg.reload();pg.locator('#realmBtn').click();pg.locator('#realmResume').click();pg.locator('#pauseOv').wait_for(state='visible');pg.locator('#pauseOv').click();pg.wait_for_function("()=>!!__g()?.expedition&&__g().returnScrolls()===0&&__g().inPlaza()")
 assert not errs,errs
 print(w,locale,'actual two page reloads: same-tick autoRepair and real TP retained, paid scroll consumed once',flush=True);b.close()
