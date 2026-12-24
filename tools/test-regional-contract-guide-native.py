from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,threading,functools,tempfile
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
root=Path(__file__).resolve().parents[1];out=Path(tempfile.mkdtemp(prefix='regional-guide-'));reg=sys.argv[1];prefix,hero,species,idprefix,target={
 'crystal':('cm',(38,1),'prismWisp','crystal','crystal:prismWisp3'),
 'marsh':('marsh',(43,25),'boneBandit','marsh','marsh:necromancerGuard1'),
 'winter':('frost',(34,1),'frostWolf','frost','frost:wolf5'),
 'fire':('fire',(39,7),'flameWisp','fire','fire:wisp3'),
 'chaos':('chaos',(27,20),'voidBoar','chaos',None)}[reg]
raw=json.loads((root/'tools'/'fixtures'/'guide'/'completed-v4.json').read_text());active=raw['active'];active['activeRegion']=reg;active['hero']['slots']=['sword',None,None,None,None];local=active['regions'][reg];local['hero']={'x':hero[0],'y':hero[1]};local['contracts']['active']={'id':idprefix+':v1:h-'+species+'-3','startKills':{species:local['kills'][species]}};key='lb_forgotten_world_v2'
(out/'index.html').write_bytes((root/'docs'/'index.html').read_bytes())
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(out)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process']);pg=b.new_context(viewport={'width':320,'height':844},locale='ru-RU',has_touch=True,is_mobile=True,reduced_motion='reduce').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.clock.install()
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(raw))+")")
 pg.goto(f'http://127.0.0.1:{server.server_port}/');pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible')
 def st():return pg.evaluate('()=>__'+prefix+'()')
 first=st();assert first['local']['hero']==local['hero'];assert first['local']['contracts']['active']['id']==local['contracts']['active']['id'];assert first['hero']['slots']==['sword',None,None,None,None]
 guide=pg.locator('#'+prefix+'Guide');print(reg,'guide',guide.inner_text(),flush=True);assert 'К цели' in guide.inner_text()
 pg.screenshot(path=str(out/f'{reg}-guide-start.png'));guide.click();initial=first['local']['kills'][species];moved=[]
 for i in range(360):
  pg.clock.run_for(135);s=st()
  if i%10==0:moved.append(s['local']['hero'])
  if s['local']['kills'][species]>initial:break
  if i%30==29:guide.click()
 assert s['local']['kills'][species]>initial,(reg,first['local']['hero'],s['local']['hero'],s['local']['kills'][species],moved)
 pg.screenshot(path=str(out/f'{reg}-guide-kill.png'))
 # Save canonical and reload, active contract/progress retained.
 pg.clock.run_for(1800);s=st()
 saved=pg.evaluate('k=>JSON.parse(localStorage.getItem(k))',key);assert saved['active']['regions'][reg]['kills'][species]>initial
 pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#'+prefix+'World').wait_for(state='visible');after=st();assert after['local']['contracts']['active']['id']==local['contracts']['active']['id'];assert after['local']['kills'][species]>=s['local']['kills'][species]
 (out/f'{reg}-guide.json').write_text(json.dumps({'initial':first['local']['hero'],'final':s['local']['hero'],'ticks':s['local']['tick']-first['local']['tick'],'kills':after['local']['kills'][species]-initial,'path':moved,'errors':errs},ensure_ascii=False));assert not errs,errs;print('PASS',reg,s['local']['hero'],s['local']['tick']-first['local']['tick'],flush=True);b.close()
