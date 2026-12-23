"""Real classic save deletion requires consent and rejects stale snapshots."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
ru=lang.startswith('ru')
key='lb_run_v1'
other=['lb_forgotten_lands_v1','lb_expedition_run_v1','lb_next_v1','lb_fifth_strike_v1','lb_profile_v1','lb_expedition_v1']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<900)
 pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000);pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri())
 # Independent real saves in all three modes.
 pg.locator('#forgottenBtn').click();pg.clock.run_for(150);pg.locator('#flBack').click()
 assert pg.evaluate("()=>localStorage.getItem('lb_forgotten_lands_v1')") is not None
 pg.locator('#realmBtn').click();pg.locator('#realmHero').select_option('warrior');pg.locator('#realmSolo').click();pg.clock.run_for(100)
 assert pg.evaluate("()=>localStorage.getItem('lb_expedition_run_v1')") is not None
 pg.reload();pg.clock.run_for(200)
 pg.locator('#heroes button[data-h="warrior"]').click();pg.clock.run_for(100)
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key) is not None
 pg.reload();pg.clock.run_for(200)
 assert pg.locator('#resumeDel').is_visible()
 raw=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 others=pg.evaluate('(keys)=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))',other)
 assert others['lb_next_v1'] is not None
 prompts=[]
 def cancel(dialog):
  prompts.append(dialog.message);dialog.dismiss()
 pg.once('dialog',cancel);pg.locator('#resumeDel').click()
 assert len(prompts)==1 and ('Только этот бой' if ru else 'Only this battle') in prompts[-1]
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==raw
 # A newer save appears after menu render. The stale button won't even prompt.
 pg.evaluate('(k)=>{const s=JSON.parse(localStorage.getItem(k));s.savedAt+=200;localStorage.setItem(k,JSON.stringify(s))}',key)
 newer=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 pg.locator('#resumeDel').click()
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==newer and len(prompts)==1
 # Simulate another tab saving while a confirmation is open; check after acceptance catches it.
 pg.evaluate("(k)=>{window.__confirm=window.confirm;window.confirm=()=>{const s=JSON.parse(localStorage.getItem(k));s.savedAt+=300;localStorage.setItem(k,JSON.stringify(s));return true;}}",key)
 pg.locator('#resumeDel').click()
 latest=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 assert latest is not None and latest!=newer
 pg.evaluate('()=>{window.confirm=window.__confirm;delete window.__confirm;}')
 # Explicit confirmation now removes only classic save. Other modes and chapter checkpoint remain byte-identical.
 def accept(dialog):
  prompts.append(dialog.message);dialog.accept()
 pg.once('dialog',accept);pg.locator('#resumeDel').click()
 assert len(prompts)==2
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key) is None
 assert not pg.locator('#resumeDel').is_visible()
 assert pg.evaluate('(keys)=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))',other)==others
 assert not errs,errs
 print(w,h,lang,'real saves: cancel, stale before confirm, stale during confirm, scoped accepted deletion',flush=True);b.close()
