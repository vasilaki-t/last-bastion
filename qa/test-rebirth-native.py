"""Native actual rebirth UI with natural seven-region v3 save and production storage core."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
w,h=map(int,sys.argv[1:3]);lang=sys.argv[3];raw=Path(sys.argv[4]).read_text();html=Path(sys.argv[5]).resolve().as_uri()+('?en' if lang=='en' else '')
seed=json.loads(raw);assert seed['v']==3 and seed['activeRegion']=='chaos' and seed['hero']['unlockedSlots']==5 and seed['regions']['chaos']['completed']
key='lb_forgotten_world_v2';backup=key+'_backup'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);page=b.new_context(viewport={'width':w,'height':h},locale='ru-RU' if lang=='ru' else 'en-US',has_touch=True,is_mobile=w<500,reduced_motion='reduce',accept_downloads=True).new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.clock.install()
 page.add_init_script("if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(raw)+")")
 page.goto(html);page.locator('#chaosWorld').wait_for(state='visible')
 def btn(s):return page.locator('#chaosWorld [data-act="rebirth:'+s+'"]')
 def act(s):btn(s).click()
 def storage():return page.evaluate("(keys)=>keys.map(k=>localStorage.getItem(k))",[key,backup])
 def world():return json.loads(storage()[0])
 def open_regions():page.locator('#chaosWorld [data-panel=regions]').click()
 open_regions();before=storage();act('open');act('boon-vigor')
 if btn('save').count():
  act('save');before=storage();act('boon-vigor')
 assert page.locator('[data-rebirth-preview]').count()==1 and page.locator('[data-rebirth-stats]>div').count()==10
 assert btn('confirm').is_disabled()
 page.clock.run_for(1800);assert storage()==before
 # Actual downloaded backup, exact validated current world, not fake placeholder.
 with page.expect_download() as d:act('export')
 downloaded=d.value.path().read_text();assert json.loads(downloaded)==world()
 assert btn('confirm').is_disabled();act('ack');assert btn('confirm').is_enabled()
 act('boon-precision');assert btn('confirm').is_disabled() and btn('ack').count()==0
 act('cancel');assert storage()==before and world()['v']==3
 act('open');act('boon-resolve');assert btn('confirm').is_disabled()
 preview=page.locator('[data-rebirth-preview]').inner_text();assert ('Новый цикл 1' if lang=='ru' else 'New cycle 1') in preview
 page.screenshot(path=f'/tmp/rebirth213-{w}-preview.png')
 with page.expect_download() as d:act('export')
 downloaded=d.value.path().read_text();prev=world();assert json.loads(downloaded)==prev
 act('ack');assert btn('confirm').is_enabled();act('confirm')
 page.wait_for_function("document.body.dataset.newCycle==='1'");new=world();assert new['v']==4 and new['cycle']=='1' and new['boon']=='resolve' and new['revision']==prev['revision']+1
 assert new['active']['activeRegion']=='green' and list(new['active']['regions'])==['green'];hero=new['active']['hero'];assert hero['unlockedSlots']==1 and hero['slots']==['sword',None,None,None,None] and not hero['gear'] and hero['pet'] is None and hero['stats']['lifesteal']==0
 caps={'health':30,'physical':16,'magic':16,'crush':16,'armor':12,'regen':6,'attackSpeed':12,'moveSpeed':8,'critDamage':12,'lifesteal':0}
 for stat,cap in caps.items():assert hero['stats'][stat]==min(cap,prev['hero']['stats'][stat]//4+(3 if stat=='armor' else 0))
 assert new['history']['recent'][0]['cycle']=='0' and new['history']['recent'][0]['stats']==prev['hero']['stats']
 assert new['history']['best']==prev['hero']['stats']
 page.reload();page.wait_for_function("document.body.dataset.newCycle==='1'");assert world()==new and not errors,errors
 print(w,lang,'PASS actual v3 preview/cancel bytes, export exactly, boon change invalidates acknowledgment, explicit confirmation v4 atomic reset/history/reload',flush=True);b.close()
