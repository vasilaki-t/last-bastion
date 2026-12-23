from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=True,has_touch=True).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,inv:true}));localStorage.setItem('lb_expedition_prep_v1',JSON.stringify({version:1,repair:false,gear:true,builder:false,reserve:1}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSolo').click();pg.wait_for_function("()=>!!__g()?.expedition&&!!__g().autoGear")
 pg.evaluate("()=>{const g=__g(),w=g.w,h=g.heroId;g.nextWaveIn=100000;g.invulnT=10000;g.w.stun[h]=0;w.x[h]=40;w.y[h]=20;g.gold=5000;for(let i=0;i<w.n;i++)if(w.kind[i]===1){w.speed[i]=0;w.dmg[i]=0;w.range[i]=.01;}g.hero.stacks.scroll_return=2;g.refreshGrid();}")
 pg.locator('#farmStatus').wait_for(state='visible')
 pg.wait_for_timeout(350)
 overlap=lambda a,b: pg.evaluate("""([a,b])=>{const x=document.querySelector(a).getBoundingClientRect(),y=document.querySelector(b).getBoundingClientRect();return x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top}""",[a,b])
 assert not overlap('#farmStatus','#inv'),(pg.locator('#farmStatus').bounding_box(),pg.locator('#inv').bounding_box())
 assert not overlap('#farmStatus','#tip'),(pg.locator('#farmStatus').bounding_box(),pg.locator('#tip').bounding_box())
 if w<=360:
  assert pg.locator('#farmExpand').is_visible() and not pg.locator('#farmReturn').is_visible()
  pg.locator('#farmExpand').click();pg.locator('#farmTP').wait_for(state='visible');assert not pg.locator('#inv').is_visible()
  pg.locator('#farmTP').click();pg.wait_for_timeout(600);print(pg.evaluate("()=>({returnAt:__g().returnAt,charges:__g().returnScrolls(),can:__g().canReturnScroll(),hero:[__g().w.x[__g().heroId],__g().w.y[__g().heroId]],state:__g().state})"),flush=True);pg.screenshot(path='dist/farm-compact-320-tp-debug.png');pg.wait_for_function("()=>__g().returnAt>0||__g().returnScrolls()===1");pg.wait_for_function("()=>__g().returnScrolls()===1&&__g().inPlaza()")
 else: assert pg.locator('#farmReturn').is_visible()
 assert not errs,errs
 print(w,locale,'no overlapping farm/inventory/tip; farm actions reachable',flush=True)
 pg.screenshot(path=f'dist/farm-compact-after-{w}x{h}.png');b.close()
