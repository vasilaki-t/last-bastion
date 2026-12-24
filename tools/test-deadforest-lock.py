"""Actual two tabs on same origin: only one can enter the persistent world."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
url=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/debug-view.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 c=b.new_context(viewport={'width':393,'height':852},locale='en-US',reduced_motion='reduce')
 a=c.new_page();z=c.new_page()
 for pg in (a,z):
  pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
  pg.goto(url)
 assert a.evaluate("!!navigator.locks") and z.evaluate("!!navigator.locks")
 a.locator('#forgottenBtn').click();a.locator('#flWorld').wait_for(state='visible')
 z.locator('#forgottenBtn').click()
 z.wait_for_function("document.querySelector('#forgottenBtn').title.includes('another tab')")
 assert not z.locator('#flWorld').is_visible()
 a.locator('#flBack').click()
 z.locator('#forgottenBtn').click();z.locator('#flWorld').wait_for(state='visible')
 assert not a.locator('#flWorld').is_visible()
 z.locator('#flBack').click()
 print('PASS two actual browser tabs: exclusive world lock prevents second launch; closing first permits second')
 b.close()
