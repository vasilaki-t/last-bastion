"""Browser regression: menu and actual Forgotten Lands entry share the three-region storage opener."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, sys
raw=Path(sys.argv[1]).read_text()
legacy=Path(sys.argv[2]).read_text()
url=Path(sys.argv[3] if len(sys.argv)>3 else 'dist/debug-view.html').resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
    pg=b.new_context(viewport={'width':320,'height':568},locale='en-US',is_mobile=True,has_touch=True,reduced_motion='reduce').new_page()
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(15000)
    pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
    pg.clock.install();pg.goto(url)
    assert 'Dead Forest' in pg.locator('#forgottenBtn small').inner_text()
    pg.locator('#forgottenBtn').click();pg.locator('#dfWorld').wait_for(state='visible')
    pg.locator('#dfWorld [data-panel=regions]').click();pg.locator('#dfWorld [data-act=home]').click()
    for _ in range(90):
        pg.clock.run_for(1500)
        if pg.evaluate("()=>__df().local.hero").get('x')==23 and pg.evaluate("()=>__df().local.hero").get('y')==18:break
    pg.locator('#dfWorld [data-panel=regions]').click();pg.locator('#dfWorld [data-act=crystaltravel]').click();pg.locator('#cmWorld').wait_for(state='visible')
    pg.locator('#cmBack').click();pg.locator('#forgottenBtn').wait_for(state='visible')
    assert 'Crystal Mines 0/5' in pg.locator('#forgottenBtn small').inner_text(),pg.locator('#forgottenBtn small').inner_text()
    assert 'Resume Forgotten Lands' in pg.locator('#forgottenBtn b').inner_text()
    pg.locator('#forgottenBtn').click();pg.locator('#cmWorld').wait_for(state='visible');assert pg.evaluate('()=>__cm().local.stage')==0
    pg.locator('#cmBack').click();pg.locator('#forgottenBtn').wait_for(state='visible')
    pg.evaluate("legacy=>{localStorage.setItem('lb_forgotten_lands_v1',legacy);localStorage.setItem('lb_forgotten_world_v2','invalid');localStorage.setItem('lb_forgotten_world_v2_backup','invalid');window.dispatchEvent(new StorageEvent('storage',{key:'lb_forgotten_world_v2'}));}",legacy)
    assert 'Check save' in pg.locator('#forgottenBtn small').inner_text()
    assert not errors,errors
    print('PASS actual menu Dead Forest → Crystal Mines 0/5 → resume; invalid v2 rejects stale v1 card.')
    b.close()
