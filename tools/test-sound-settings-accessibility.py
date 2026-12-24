"""Sound setting labels and selected state, with real audio construction disabled."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
url=Path(sys.argv[4] if len(sys.argv)>4 else 'dist/debug-view.html').resolve().as_uri()
ru=locale.startswith('ru')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900).new_page()
 pg.add_init_script("""Object.defineProperty(window,'AudioContext',{configurable:true,value:class{constructor(){throw Error('Audio rendering disabled in accessibility test')}}});if(localStorage.getItem('lb_mute')===null)localStorage.setItem('lb_mute','1');""")
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(url)
 def open_settings():
  pg.locator('#cfg2').click()
  assert pg.get_by_role('group',name='Звук' if ru else 'Sound').is_visible()
 def controls():
  return (pg.get_by_role('button',name='Включить звук' if ru else 'Enable sound'),pg.get_by_role('button',name='Выключить звук' if ru else 'Disable sound'))
 def selected(muted):
  on,off=controls()
  assert on.get_attribute('aria-pressed')==str(not muted).lower()
  assert off.get_attribute('aria-pressed')==str(muted).lower()
  assert pg.evaluate("localStorage.getItem('lb_mute')")==('1' if muted else '0')
 open_settings();selected(True)
 on,off=controls();on.press('Enter');selected(False)
 off.press('Space');selected(True)
 pg.locator('#setClose').click();pg.reload();open_settings();selected(True)
 assert not errs,errs
 print(w,h,locale,'PASS named sound group, selected control, keyboard toggle, reload and unavailable audio',flush=True)
 b.close()
