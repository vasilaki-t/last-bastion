from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime, timedelta, timezone
import hashlib,json,sys,os
with sync_playwright() as p:
 results=[]
 for file in [Path(sys.argv[1]),Path(sys.argv[2])]:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
  pg=b.new_page(viewport={'width':393,'height':852}, reduced_motion='no-preference')
  pg.add_init_script("""localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))""")
  t=datetime(2026,12,24,tzinfo=timezone.utc)
  pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1))
  pg.goto(file.resolve().as_uri())
  pg.evaluate("()=>document.querySelector('#forgottenBtn').click()")
  pg.clock.run_for(700)
  pg.evaluate("()=>document.querySelector('#flGuide').click()")
  pg.clock.run_for(15000)
  data=pg.evaluate("()=>__fl()")
  digest=hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
  print(file,data['tick'],data['hero'],data['hp'],data['kills']['wolf'],digest,flush=True);results.append(data);b.close()
 assert results[0]==results[1],[(r['tick'],r['hero'],r['kills'],r['hp']) for r in results]
 print('COMPLETE CORE STATE EXACT',flush=True)
