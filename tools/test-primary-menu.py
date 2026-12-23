"""Primary mode cards: above-fold real controls, persisted progress, locale, no duplicate mode IDs."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,math
w,h,lang=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
ru=lang.startswith('ru')
key='lb_forgotten_lands_v1'
ids=['forgottenBtn','defenseBtn','fifthBtn','realmBtn','grandBtn','academyBtn','arenaBtn','tacticBtn','friendlyBtn','friendChallengeBtn','coopBtn','journalBtn','cfg2']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 ctx=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<900)
 pg=ctx.new_page();pg.set_default_timeout(20000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 url=Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri()
 pg.goto(url);pg.clock.run_for(250)
 assert all(pg.locator('#'+id).count()==1 for id in ids)
 primary=pg.locator('#modePrimary')
 assert primary.locator('#forgottenBtn').count()==1 and primary.locator('#defenseBtn').count()==1
 def visible_card(id):
  box=pg.locator('#'+id).bounding_box()
  assert box['y']>=0 and box['y']+box['height']<=h and box['x']>=0 and box['x']+box['width']<=w,(id,box)
  assert pg.locator('#'+id).evaluate('(e)=>e.scrollWidth<=e.clientWidth&&e.scrollHeight<=e.clientHeight'),id
 for id in ['forgottenBtn','defenseBtn']:visible_card(id)
 assert pg.locator('#forgottenBtn b').inner_text()==('Забытые земли' if ru else 'Forgotten Lands')
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key) is None
 pg.locator('#defenseBtn').click();pg.clock.run_for(600)
 assert pg.locator('#diff').evaluate('(e)=>document.activeElement===e')
 pg.locator('#forgottenBtn').click()
 pg.clock.run_for(250)
 before=pg.evaluate('()=>__fl().hero')
 pg.keyboard.down('a');pg.clock.run_for(700);pg.keyboard.up('a')
 after=pg.evaluate('()=>__fl().hero')
 assert after!=before,(before,after)
 pg.locator('#flBack').click();pg.clock.run_for(250)
 raw=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 assert raw is not None
 assert pg.locator('#forgottenBtn b').inner_text()==('Продолжить Забытые земли' if ru else 'Resume Forgotten Lands')
 assert '0/6' in pg.locator('#forgottenBtn small').inner_text()
 pg.locator('#start [data-locale]').select_option('en' if ru else 'ru');pg.clock.run_for(150)
 assert pg.locator('#forgottenBtn b').inner_text()==('Resume Forgotten Lands' if ru else 'Продолжить Забытые земли')
 assert pg.locator('#defenseBtn b').inner_text()==('Bastion defense' if ru else 'Оборона Бастиона')
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==raw
 pg.locator('#forgottenBtn').click()
 assert pg.evaluate('()=>__fl().hero')==after
 pg.locator('#flBack').click()
 # Legacy save + maximum legal XP to exercise large resume label on narrow screens.
 pg.evaluate("""k=>{const s=JSON.parse(localStorage.getItem(k));delete s.patrolRaids;delete s.dodgeCd;s.xp=1000000000;localStorage.setItem(k,JSON.stringify(s))}""",key)
 legacy=pg.evaluate('(k)=>localStorage.getItem(k)',key)
 pg.reload();pg.clock.run_for(200)
 assert pg.locator('#forgottenBtn b').inner_text()==('Resume Forgotten Lands' if ru else 'Продолжить Забытые земли')
 assert str(1+math.floor(math.sqrt(1000000000/35))) in pg.locator('#forgottenBtn small').inner_text()
 for id in ['forgottenBtn','defenseBtn']:visible_card(id)
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)==legacy
 pg.evaluate("(k)=>{localStorage.setItem(k+'_backup',localStorage.getItem(k));localStorage.setItem(k,'corrupt-test')}",key)
 pg.reload();pg.clock.run_for(200);assert pg.locator('#forgottenBtn b').inner_text()==('Resume Forgotten Lands' if ru else 'Продолжить Забытые земли')
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)=='corrupt-test'
 assert pg.evaluate("(k)=>localStorage.getItem(k+'_backup')",key)==legacy
 pg.evaluate("(k)=>localStorage.removeItem(k+'_backup')",key);pg.reload();pg.clock.run_for(200)
 assert pg.locator('#forgottenBtn small').inner_text()==('Check save' if ru else 'Проверь сохранение')
 assert pg.evaluate('(k)=>localStorage.getItem(k)',key)=='corrupt-test'
 for id,overlay in [('fifthBtn','fifthOv'),('realmBtn','realmOv'),('grandBtn','realmOv'),('academyBtn','academyOv'),('arenaBtn','arena'),('tacticBtn','tacticSchool'),('friendlyBtn','friendlyDuel'),('friendChallengeBtn','friendChallengeOv'),('coopBtn','coopOv'),('journalBtn','journal'),('cfg2','settings')]:
  pg.reload();pg.clock.run_for(120)
  pg.locator('#'+id).click();pg.clock.run_for(200)
  assert pg.locator('#'+overlay).is_visible(),(id,overlay)
 assert not errs,errs
 print(w,h,lang,'primary modes above fold; real movement save/resume; old, long and corrupt saves; locale; all original modes launch',flush=True)
 b.close()
