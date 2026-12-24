"""Synthetic classic carry fixture: start exact real game, copy fresh v1 save metadata and hero schema, then create documented chapter2 carry with 9 equipped, 1 pack, paid-level2 reaper. Subsequent interactions are native, no direct game state edits."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os,threading,functools
from datetime import datetime,timezone,timedelta
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
w=int(sys.argv[1]);lang=sys.argv[2];asset=Path(sys.argv[3]).resolve();patched=sys.argv[4]=='fixed';ru=lang.startswith('ru')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(asset.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
with sync_playwright() as p:
 raw=json.loads((Path(__file__).resolve().parent/'fixtures'/'synthetic-carry-320.json').read_text())
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);ctx=b.new_context(viewport={'width':w,'height':700},locale=lang,is_mobile=True,has_touch=True,reduced_motion='reduce');pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(20000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d',inv:true,smartSpeed:false}));if(!localStorage.getItem('lb_run_v1'))localStorage.setItem('lb_run_v1',"+json.dumps(json.dumps(raw))+")")
 pg.goto(url);pg.locator('#resumeGo').tap();pg.wait_for_function("()=>!!__g()&&__g().state==='playing'&&__g().hero.items.length===9")
 def snap():return pg.evaluate("()=>({wave:__g().wave,gold:__g().gold,items:__g().hero.items.slice(),pack:__g().hero.backpack.slice(),levels:{...__g().hero.itemLevels},level:__g().hero.level,chapter:__g().chapter.id})")
 def tap(sel):pg.locator(sel).tap()
 if pg.locator('#pauseOv').is_visible():tap('#pauseOv')
 if pg.locator('#spd').is_visible():tap('#spd');tap('#spd')
 else:tap('#cfg');tap('#sgSpd');tap('#sgSpd');tap('#setClose')
 assert pg.locator('#spd').inner_text()=='×4'
 tap('#plaza button:nth-child(2)');pg.locator('#shop').wait_for(state='visible')
 before=snap();blocked=pg.locator('#shop [data-act="buy:bastion_crown"]');assert blocked.is_disabled();reason=blocked.locator('.purchaseBlock').inner_text()
 print(w,lang,'synthetic old carry loaded actual',before,'blocked reason',reason,'pack move controls',pg.locator('#inv [data-bp]').count(),flush=True)
 assert ('слот' if ru else 'slot') in reason.lower()
 if patched:
  assert pg.locator('#shop [data-inventory-space]').is_visible()
  assert ('рюкзак' if ru else 'backpack') in reason.lower()
  # Explicit free slot action without closing shop. Choose tunic, preserving recipe components.
  pg.locator('#shop [data-inventory-space] summary').tap()
  btn=pg.locator('#shop [data-act="packSlot:8:tunic"]');assert btn.is_enabled();pg.screenshot(path=str(asset.parent/f'{asset.stem}-{w}-free-slot.png'));btn.tap()
  pg.wait_for_function("()=>__g().hero.items.length===8&&__g().hero.backpack.includes('tunic')")
  after=snap();assert set(after['items'])==set(before['items'])-{'tunic'} and len(after['pack'])==2
  assert pg.locator('#shop').is_visible() and after['gold']==before['gold'];print('actual free slot move tunic to backpack; gold unchanged',after['gold'],flush=True)
  # A recipe can now be bought without selling, but use cheaper actual component craft.
 else:
  assert pg.locator('#inv [data-bp]').count()==0
  print('BASELINE cannot move equipped gear to free backpack slot with shop open',flush=True)
 # Actual paid recipe consumes two owned components in full/near-full inventory.
 recipe=pg.locator('#shop [data-act="buy:duelist_blade"]');assert recipe.is_enabled()
 cost=int(recipe.locator('[data-recipe-total]').get_attribute('data-recipe-total'));prev=snap();recipe.tap();pg.wait_for_function("()=>__g().hero.items.includes('duelist_blade')")
 curr=snap();assert 'iron_sword' not in curr['items'] and 'gloves_agility' not in curr['items'] and len(curr['items'])==len(prev['items'])-1
 assert curr['gold']<=prev['gold']-cost+30, (curr,prev,cost)
 print('actual recipe',cost,'components consumed',prev['items'],curr['items'],flush=True)
 # Actual upgrade of previously level2 reaper blade; no extra slot.
 upgrade=pg.locator('#shop [data-act="buy:reaper_blade"]');assert upgrade.is_enabled();prev=snap();upgrade.tap();pg.wait_for_function("()=>__g().hero.itemLevels.reaper_blade===3")
 curr=snap();assert curr['items']==prev['items'];print('actual reaper upgrade level3',curr,flush=True)
 # Recommended build purchase uses real quote and does not sell gear.
 rec=pg.locator('#shop [data-act^="buildBuy:"]').first
 if rec.count() and rec.is_enabled():
  act=rec.get_attribute('data-act');_,item,cost=act.split(':');old=snap();rec.tap()
  pg.wait_for_function("p=>__g().gold<=p.gold-p.cost+30&&( __g().hero.items.includes(p.item)||__g().hero.backpack.includes(p.item))",arg={'gold':old['gold'],'cost':int(cost),'item':item})
  curr=snap();print('actual recommended build purchase',act,old['gold'],'→',curr['gold'],flush=True)
 else:print('No affordable build recommendation at this state',flush=True)
 tap('#shop [data-act=close]');pg.reload();pg.locator('#resumeGo').tap();pg.wait_for_function("()=>!!__g()&&__g().hero.itemLevels.reaper_blade===3")
 after=snap();assert after['items']==curr['items'] and after['pack']==curr['pack'];assert not errors,errors
 print('PASS' if patched else 'BASELINE',w,'x4 actual transaction/reload',flush=True);b.close()
