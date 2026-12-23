from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];webgl=len(sys.argv)>4
args=['--no-sandbox','--no-zygote','--single-process']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist'] if webgl else ['--disable-webgl','--disable-gpu'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=args)
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<500).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({inv:true,story:false}));localStorage.setItem('lb_expedition_v1',JSON.stringify({version:1,heroes:{warrior:{xp:980,bonus:{str:0,agi:0,int:0},claims:{},routes:{meadow:1,winter:1,ash:1,swamp:1,desert:1}}}}))")
 pg.goto(Path('docs/index.html').resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmWorld summary').click();pg.locator('[data-route="crystal"]').click()
 assert ('Ледниковый копейщик' if locale=='ru-RU' else 'Glacier Lancer') in pg.locator('#realmOv').inner_text()
 pg.locator('#realmSolo').click();pg.wait_for_function("()=>__g()?.expedition?.crystalWardens===1")
 pg.evaluate("()=>{const g=__g();g.wave=10;g.nextWaveIn=1e9;g.invulnT=10000;g.startFinal();g.refreshGrid();}")
 pg.wait_for_function("()=>__g().finalBossMarkers().length===4")
 info=pg.evaluate("()=>{const g=__g();return g.finalBossMarkers().map(m=>({id:g.enemyTypes[g.w.type[m.id]],name:g.c.enemies[g.enemyTypes[g.w.type[m.id]]].name,awake:!!m.awakened}))}")
 assert [x['id'] for x in info]==['mirror_weaver','prism_sentinel','glacier_lancer','amethyst_oracle'] and not any(x['awake'] for x in info),info
 pg.locator('#finaleBoss2').click();pg.wait_for_function("()=>__g().focusedEnemy()===__g().finalBossMarkers()[1].id")
 pg.evaluate("()=>{const g=__g(),m=g.finalBossMarkers()[1],w=g.w,h=g.heroId;w.x[h]=w.x[m.id]+2;w.y[h]=w.y[m.id];g.refreshGrid();}")
 pg.wait_for_function("()=>__g().finalAwakened===1")
 assert pg.evaluate("()=>!!__g().finalBossMarkers()[1].awakened")
 assert not errs,errs;print(w,locale,'four unique actual bosses, selected prism awakened only; renderer',pg.evaluate("()=>document.body.dataset.renderer"),flush=True)
 pg.wait_for_timeout(500)
 overlap=lambda a,b: pg.evaluate("""([a,b])=>{const x=document.querySelector(a).getBoundingClientRect(),y=document.querySelector(b).getBoundingClientRect();return x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top}""",[a,b])
 assert not overlap('#tip','#bossBar')
 assert not overlap('#tip','#inv')
 assert not overlap('#tip','#holdPosition')
 assert not overlap('#tip','#dodge')
 assert not overlap('#mm','#holdPosition')
 assert pg.locator('#bossTactic').is_visible() and pg.locator('#bossHealthText').is_visible()
 assert pg.evaluate("getComputedStyle(document.querySelector('#banner')).visibility==='hidden'")
 pg.screenshot(path=f'dist/boss-layout-{w}x{h}.png')
 print(pg.evaluate("""()=>Object.fromEntries(['heroPanel','bossBar','finaleBosses','finalePrep','bossTactic','bossProgress','skills','skQ','dodge','holdPosition','inv','tip','ctl','mm','finaleWall','finaleQuick'].map(id=>{let e=document.getElementById(id);if(!e)return [id,null];let r=e.getBoundingClientRect();return [id,[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),getComputedStyle(e).display]]}))"""),flush=True);b.close()
