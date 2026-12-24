"""Actual Forgotten Lands locale switch, accessible control names and keyboard map/pause."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
ru=lang.startswith('ru'); key='lb_forgotten_lands_v1'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<900)
 pg=ctx.new_page();pg.clock.install();pg.set_default_timeout(20000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri())
 def state():return pg.evaluate('()=>__fl()')
 def aria(sel,expected):assert pg.locator(sel).get_attribute('aria-label')==expected,(sel,pg.locator(sel).get_attribute('aria-label'),expected)
 def labels(r):
  expect=['Задания','Оружие','Статы','База','Карта','Мир'] if r else ['Quests','Gear','Stats','Base','Map','World']
  assert pg.locator('#flNav button').all_inner_texts()==expect,pg.locator('#flNav button').all_inner_texts()
  assert pg.locator('#flNav button').evaluate_all('(a)=>a.map(e=>e.getAttribute("aria-label"))')==expect
  aria('#flBack','Вернуться в главное меню' if r else 'Return to main menu')
  aria('#flPause','Пауза' if r else 'Pause game')
  aria('#flPanelClose','Закрыть панель' if r else 'Close panel')
  aria('#flStick','Джойстик движения' if r else 'Movement joystick')
  aria('#flMini','Открыть карту' if r else 'Open map')
  aria('#flCanvas','Игровая карта' if r else 'World map')
  tab=pg.locator('#flMini');assert tab.get_attribute('role')=='button' and tab.get_attribute('tabindex')=='0'
  assert pg.locator('#flNav button').evaluate_all('(a)=>a.every(e=>e.getAttribute("aria-controls")==="flPanel" && e.getAttribute("aria-pressed")==="false")')
  assert all(pg.locator(f'#flDpad button[data-dir="{d}"]').get_attribute('aria-label') for d in ['0,-1','-1,0','1,0','0,1'])
  assert pg.locator('#flWeaponsHud button').count()==5 and pg.locator('#flWeaponsHud button').evaluate_all('(a)=>a.every(e=>e.getAttribute("aria-label"))')
  assert pg.locator('#flNav button').evaluate_all('(a)=>a.every(e=>e.scrollWidth<=e.clientWidth)')
 pg.locator('#forgottenBtn').click();pg.clock.run_for(300);labels(ru)
 before=state()['hero'];pg.locator('#flCanvas').focus();pg.keyboard.down('a');pg.clock.run_for(500);pg.keyboard.up('a');after=state()['hero'];assert after!=before
 # Focused button activation: Space pauses, never accidentally triggers combat dash.
 pg.locator('#flPause').focus();pg.keyboard.press('Space')
 assert pg.locator('#flPause').get_attribute('aria-pressed')=='true'
 aria('#flPause','Продолжить игру' if ru else 'Resume game')
 assert state()['dodgeCd']==0
 tick=state()['tick'];pg.clock.run_for(500);assert state()['tick']==tick
 pg.keyboard.press('Space');assert pg.locator('#flPause').get_attribute('aria-pressed')=='false'
 aria('#flPause','Пауза' if ru else 'Pause game')
 # Main minimap behaves like a labeled keyboard button rather than dodge hotkey.
 pg.locator('#flMini').focus();pg.keyboard.press('Enter')
 assert pg.locator('#flPanel').is_visible() and pg.locator('#flMini').get_attribute('aria-expanded')=='true'
 assert pg.locator('#flNav [data-panel="map"]').get_attribute('aria-pressed')=='true'
 assert pg.locator('#flNav [aria-pressed="true"]').count()==1
 pg.locator('#flPanelClose').click();assert pg.locator('#flPanel').is_hidden();assert pg.locator('#flMini').get_attribute('aria-expanded')=='false'
 pg.locator('#flNav [data-panel="gear"]').focus();pg.keyboard.press('Space')
 assert pg.locator('#flPanel').is_visible() and pg.locator('#flNav [data-panel="gear"]').get_attribute('aria-pressed')=='true'
 assert state()['dodgeCd']==0
 pg.keyboard.press('Escape');assert pg.locator('#flPanel').is_hidden()
 pg.locator('#flBack').click();raw=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 assert raw and pg.locator('#forgottenBtn b').inner_text()==('Продолжить Забытые земли' if ru else 'Resume Forgotten Lands')
 pg.locator('#start [data-locale]').select_option('en' if ru else 'ru');pg.clock.run_for(200)
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==raw
 pg.locator('#forgottenBtn').click();pg.clock.run_for(250);labels(not ru)
 assert state()['hero']==after
 pg.locator('#flBack').click();pg.locator('#start [data-locale]').select_option('ru' if ru else 'en')
 pg.locator('#forgottenBtn').click();pg.clock.run_for(200);labels(ru)
 assert state()['hero']==after
 pg.screenshot(path=f'/tmp/ux-fl-locales-{w}-{lang}.png')
 assert not errs,errs
 print(w,h,lang,'locale round-trip, nav/accessibility, pause/map keyboard, real save/resume',flush=True)
 b.close()
