"""Actual native Forgotten Lands portability acceptance; produces results only after assertions.
Usage: python tools/test-forgotten-portable-native.py BUILD_HTML WIDTH HEIGHT LANG OUTPUT_DIR
LANG: ru or en. Uses committed natural v1/v4 fixtures only; no user storage or network.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import functools, threading, json, math, os, sys

asset=Path(sys.argv[1]).resolve()
width,height=map(int,sys.argv[2:4])
ru=sys.argv[4]=='ru'
out=Path(sys.argv[5]).resolve();out.mkdir(parents=True,exist_ok=True)
fixtures=Path(__file__).resolve().parents[1]/'packages/core/test/fixtures'
v1=fixtures/'natural-green-complete-v1.json'
v4=fixtures/'natural-chaos-complete-v4-old.json'
V1='lb_forgotten_lands_v1';V2='lb_forgotten_world_v2'
KEYS=[V1,V1+'_backup',V2,V2+'_backup']
ALBUM='lb_fl_adventure_ledger_v1';ALBUM_RAW='{"v":1,"stealth":{"west":56}}'
OTHER='lb_portability_native_sentinel';OTHER_RAW='unchanged test sentinel'
LOCK='lb-forgotten-world-exclusive'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{asset.name}'
def summary(raw):
 w=json.loads(raw);active=w.get('active',w);hero=w if w['v']==1 else active['hero']
 return dict(version=w['v'],region='green' if w['v']==1 else active['activeRegion'],cycle=w.get('cycle','0'),level=1+math.floor(math.sqrt(hero['xp']/35)),xp=hero['xp'],slots=hero['unlockedSlots'],equipped=sum(x is not None for x in hero['slots']),gold=hero['gold'],ore=hero['ore'],wood=hero['wood'],crystals=hero['crystals'],souls=hero['souls'],shards=hero['shards'])
def hero_of(raw):
 w=json.loads(raw);return w if w['v']==1 else w.get('active',w)['hero']
def assert_earned(original,restored):
 a,b=hero_of(original),hero_of(restored)
 for k in ('xp','gold','ore','wood','crystals','souls','shards','stats','gear','slots','owned','unlockedSlots','weaponLevels','deaths'):
  assert a[k]==b[k],(k,a[k],b[k])
 wa,wb=json.loads(original),json.loads(restored)
 assert wa['v']==wb['v']
 if wa['v']==1:
  for k in ('quest','defense','completed','kills','claimed','hero'):
   assert wa[k]==wb[k],k
 else:
  assert wa['cycle']==wb['cycle'] and wa['history']==wb['history']
  assert wa['active']['activeRegion']==wb['active']['activeRegion']
  assert set(wa['active']['regions'])==set(wb['active']['regions'])
  for name,local in wa['active']['regions'].items():
   other=wb['active']['regions'][name]
   for k in ('quest','stage','completed','kills','claimed','hero'):
    if k in local:assert local[k]==other[k],(name,k)
def storage(page):
 return page.evaluate("(keys)=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))",KEYS)
def unrelated(page):
 assert page.evaluate("(keys)=>keys.map(k=>localStorage.getItem(k))",[ALBUM,OTHER])==[ALBUM_RAW,OTHER_RAW]
def empty(page):
 assert storage(page)==dict.fromkeys(KEYS),storage(page);unrelated(page)
def active(page):
 return page.evaluate("()=>[__fl(),__df(),__cm(),__marsh(),__frost(),__fire(),__chaos()].some(x=>x!==null)")
def open_dialog(page):
 page.locator('#flPortableOpen').click()
 expect(page.locator('#flPortableDialog')).to_be_visible()
 assert page.locator('#flPortableDialog').evaluate('(d)=>d.open&&d.contains(document.activeElement)')
 box=page.locator('#flPortableDialog').bounding_box()
 bounds=page.evaluate("()=>({w:innerWidth,h:innerHeight})")
 assert box and box['width']<=bounds['w']+1 and box['height']<=bounds['h']+1,(box,bounds)
def close_dialog(page):
 page.locator('#flPortableClose').click()
 expect(page.locator('#flPortableDialog')).to_be_hidden()
def choose(page,file):
 with page.expect_file_chooser() as fc:page.locator('#flPortableChoose').click()
 fc.value.set_files(file)
 expect(page.locator('#flPortableDialog')).to_have_attribute('aria-busy','false',timeout=15000)
def expect_preview(page,raw):
 s=summary(raw);pv=page.locator('#flPortablePreview')
 expect(pv).to_be_visible()
 text=pv.inner_text()
 assert ('Уровень ' if ru else 'Level ')+str(s['level']) in text,text
 assert ('Цикл ' if ru else 'Cycle ')+s['cycle'] in text,text
 assert 'XP: '+str(s['xp']) in text,text
 assert str(s['equipped'])+'/'+str(s['slots']) in text,text
 for label,key in [(('Золото' if ru else 'Gold'),'gold'),(('Руда' if ru else 'Ore'),'ore'),(('Древесина' if ru else 'Wood'),'wood'),(('Кристаллы' if ru else 'Crystals'),'crystals'),(('Души' if ru else 'Souls'),'souls'),(('Осколки' if ru else 'Shards'),'shards')]:
  assert label+': '+str(s[key]) in text,text
 return text
def confirm(page):
 expect(page.locator('#flPortableConfirm')).to_be_enabled()
 page.locator('#flPortableConfirm').click()
 expect(page.locator('#flPortableDialog')).to_have_attribute('aria-busy','false',timeout=15000)
def verify_pair(page,original):
 vals=storage(page);is_legacy=json.loads(original)['v']==1;main=V1 if is_legacy else V2
 assert vals[main] and vals[main]==vals[main+'_backup'],vals.keys()
 for k in KEYS:
  if k not in [main,main+'_backup']:assert vals[k] is None,k
 assert_earned(original,vals[main]);unrelated(page)
 assert not active(page)
 expect(page.locator('#start')).to_be_visible()
 return vals[main]

with sync_playwright() as p:
 executable=os.environ.get('CHROMIUM_EXECUTABLE')
 if not executable and Path('/tmp/chromium').is_file():executable='/tmp/chromium'
 browser=p.chromium.launch(executable_path=executable,args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote'])
 errors=[]
 def new_context():
  ctx=browser.new_context(viewport={'width':width,'height':height},locale='ru-RU' if ru else 'en-US',has_touch=width<500,is_mobile=width<500,reduced_motion='reduce',accept_downloads=True)
  ctx.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));localStorage.setItem('lb_language_v1',"+json.dumps('ru' if ru else 'en')+");localStorage.setItem("+json.dumps(ALBUM)+","+json.dumps(ALBUM_RAW)+");localStorage.setItem("+json.dumps(OTHER)+","+json.dumps(OTHER_RAW)+");")
  return ctx
 def new_page(ctx):
  pg=ctx.new_page();pg.set_default_timeout(10000);pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url)
  expect(pg.locator('#flPortableOpen')).to_be_visible()
  assert pg.evaluate("()=>!!navigator.locks?.request")
  return pg
 def start_game(pg,selector):
  # No simulation advance is needed to verify restoration; the real renderer must accept the restored save.
  pg.locator('#forgottenBtn').click()
  expect(pg.locator(selector)).to_be_visible(timeout=15000)
  assert active(pg);unrelated(pg)
  pg.screenshot(path=str(out/f'{width}-{selector[1:]}-resume.png'))
 # Fresh v1: actual native file chooser, cancel without writes, reselect and confirm.
 ctx=new_context();pg=new_page(ctx);empty(pg);open_dialog(pg);choose(pg,str(v1))
 text=expect_preview(pg,v1.read_text());assert ('Дата экспорта не указана' if ru else 'No export date supplied') in text
 empty(pg);pg.keyboard.press('Escape');expect(pg.locator('#flPortableDialog')).to_be_hidden();empty(pg)
 open_dialog(pg);choose(pg,str(v1));empty(pg);confirm(pg);legacy=verify_pair(pg,v1.read_text())
 pg.screenshot(path=str(out/f'{width}-v1-restored.png'));close_dialog(pg)
 pg.reload();assert storage(pg)[V1]==legacy;unrelated(pg);start_game(pg,'#flWorld');ctx.close()
 # Fresh v4: actual natural save (cycle1, all five weapons), export canonical copy with actual source/date.
 ctx=new_context();pg=new_page(ctx);empty(pg);open_dialog(pg);choose(pg,str(v4));expect_preview(pg,v4.read_text());empty(pg)
 pg.screenshot(path=str(out/f'{width}-v4-preview.png'));confirm(pg);world=verify_pair(pg,v4.read_text())
 close_dialog(pg);pg.reload();assert storage(pg)[V2]==world;open_dialog(pg);before=storage(pg)
 pg.locator('#flPortableExport').click();expect(pg.locator('#flPortableDownload')).to_be_visible()
 expect_preview(pg,world);assert storage(pg)==before
 with pg.expect_download() as event:pg.locator('#flPortableDownload').click()
 dl=event.value;download_file=out/f'{width}-download.json';dl.save_as(str(download_file))
 wrapper=json.loads(download_file.read_text());assert set(wrapper)=={'format','version','exportedAt','source','payload'}
 assert wrapper['format']=='last-bastion-forgotten-world' and wrapper['version']==1 and wrapper['source']=='v2-primary' and wrapper['exportedAt']>0
 assert wrapper['payload']==json.loads(world);assert storage(pg)==before;unrelated(pg)
 close_dialog(pg);start_game(pg,'#chaosWorld');ctx.close()
 # Export wrapper can be selected and restored in a completely fresh context.
 ctx=new_context();pg=new_page(ctx);empty(pg);open_dialog(pg);choose(pg,str(download_file));expect_preview(pg,world)
 empty(pg);confirm(pg);assert verify_pair(pg,world)==world;ctx.close()
 # Every existing key blocks restore, including corrupt and empty string. All fixture mutations are test-only.
 ctx=new_context();pg=new_page(ctx);empty(pg)
 occupied_cases=0
 for k in KEYS:
  for value in ['', 'corrupt']:
   pg.evaluate("([k,v])=>localStorage.setItem(k,v)", [k,value])
   old=storage(pg);open_dialog(pg);choose(pg,str(v1));expect_preview(pg,v1.read_text())
   expect(pg.locator('#flPortableConfirm')).to_be_disabled();assert storage(pg)==old
   assert ('уже есть сохранение' if ru else 'already contains a save') in pg.locator('#flPortableWarning').inner_text()
   close_dialog(pg);assert storage(pg)==old;unrelated(pg)
   pg.evaluate("(k)=>localStorage.removeItem(k)",k);occupied_cases+=1
 empty(pg);open_dialog(pg)
 # Actual explicit invalid UTF-8 file payload. No decoded replacement character can become a valid save.
 choose(pg,{'name':'bad.json','mimeType':'application/json','buffer':b'{"v":1,"bad":"\xff"}'})
 expect(pg.locator('#flPortablePreview')).to_be_hidden();expect(pg.locator('#flPortableConfirm')).to_be_hidden();empty(pg)
 assert ('UTF-8' in pg.locator('#flPortableStatus').inner_text())
 close_dialog(pg)
 # Real same-origin second-tab lock, no test-side save writes; busy then explicit retry.
 blocker=new_page(ctx)
 blocker.evaluate("(name)=>{void navigator.locks.request(name,{mode:'exclusive'},lock=>new Promise(resolve=>{window.releasePortableTest=resolve}));}",LOCK)
 blocker.wait_for_function("()=>typeof window.releasePortableTest==='function'")
 open_dialog(pg);choose(pg,str(v4));empty(pg);confirm(pg)
 assert ('занято' if ru else 'holds the save lock') in pg.locator('#flPortableStatus').inner_text()
 empty(pg);expect(pg.locator('#flPortableConfirm')).to_be_enabled()
 blocker.evaluate("()=>window.releasePortableTest()")
 pg.wait_for_function("async name=>!(await navigator.locks.query()).held.some(l=>l.name===name)",arg=LOCK)
 confirm(pg);verify_pair(pg,v4.read_text());ctx.close()
 assert not errors,errors
 result={'width':width,'height':height,'locale':'ru' if ru else 'en','v1_raw_restore':True,'v4_raw_restore':True,'downloaded_wrapper_roundtrip':True,'explicit_cancel_no_write':True,'occupied_cases':occupied_cases,'fatal_utf8':True,'native_lock_busy_retry':True,'real_green_chaos_launch':True,'album_other_bytes_preserved':True,'errors':errors}
 (out/f'{width}-portable.json').write_text(json.dumps(result,ensure_ascii=False))
 print(json.dumps(result,ensure_ascii=False),flush=True)
 browser.close()
server.shutdown()
