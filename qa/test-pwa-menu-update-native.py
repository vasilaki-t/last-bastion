from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlsplit
import sys,threading,functools,time,json
base=Path(sys.argv[1]).resolve();lang=sys.argv[2];w,h=map(int,sys.argv[3:5]);state={'file':'candidate.html','requests':[],'delay':0,'status':200}
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def serve(self,head):
  if urlsplit(self.path).path not in ('/','/index.html'):return False
  file=state['file'];state['requests'].append(('HEAD' if head else 'GET',self.path,file))
  if head:time.sleep(state['delay'])
  data=(base/file).read_bytes();status=state['status'] if head else 200
  self.send_response(status);self.send_header('Content-Type','text/html');self.send_header('Cache-Control','public, max-age=600');self.send_header('Content-Length',str(len(data) if status==200 else 0));self.end_headers()
  if not head and status==200:self.wfile.write(data)
  return True
 def do_GET(self):
  if not self.serve(False):super().do_GET()
 def do_HEAD(self):
  if not self.serve(True):super().do_HEAD()
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(base/'site')));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/?qa=keep#local'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote'])
 def context():
  c=b.new_context(viewport={'width':w,'height':h},locale=lang,is_mobile=w<500,has_touch=w<500)
  pg=c.new_page();pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))");return c,pg
 c,pg=context();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(url);old=pg.locator('#menuUpdateVersion').inner_text();assert pg.locator('#menuUpdateBtn').is_visible()
 pg.locator('#defenseBtn').tap();pg.locator('#heroes [data-h=warrior]').tap();pg.wait_for_function("()=>__g()?.state==='playing'");pg.locator('#dodge').tap();pg.wait_for_function("()=>__g().tick>=30");assert not pg.locator('#menuUpdateBtn').is_visible()
 before=pg.evaluate("()=>({tick:__g().tick,seed:__g().seed,wall:__g().w.hp[__g().bastionId]})");print('actual active',before,flush=True)
 pg.reload();pg.locator('#resumeGo').wait_for(state='visible');raw=pg.evaluate("localStorage.getItem('lb_run_v1')");saved=json.loads(raw);assert saved['seed']==before['seed'] and saved['tick']>=before['tick']
 c.set_offline(True);count=len(state['requests']);pg.locator('#menuUpdateBtn').tap();assert pg.url==url and len(state['requests'])==count and pg.evaluate("localStorage.getItem('lb_run_v1')")==raw
 print('offline',pg.locator('#menuUpdateStatus').inner_text(),'requests',len(state['requests']),flush=True);pg.screenshot(path=str(base/f'offline-{w}.png'))
 c.set_offline(False);state['status']=503;pg.locator('#menuUpdateBtn').tap();pg.wait_for_function("()=>!!document.querySelector('#menuUpdateStatus').textContent&&!document.querySelector('#menuUpdateBtn').disabled");assert pg.url==url and pg.evaluate("localStorage.getItem('lb_run_v1')")==raw;print('failed preflight',pg.locator('#menuUpdateStatus').inner_text(),flush=True)
 state['status']=200;state['file']='candidate-new.html';pg.locator('#menuUpdateBtn').tap();pg.wait_for_url('**refresh=*');pg.locator('#menuUpdateVersion').wait_for(state='visible');new=pg.locator('#menuUpdateVersion').inner_text();print('loaded fresh document',new,pg.url,'was',old,'requests',state['requests'],flush=True);assert new!=old and 'qa=keep' in pg.url and pg.url.endswith('#local') and pg.evaluate("localStorage.getItem('lb_run_v1')")==raw
 pg.locator('#resumeGo').tap();pg.wait_for_function("s=>__g()?.seed===s.seed&&__g().tick>=s.tick",arg={'tick':saved['tick'],'seed':saved['seed']});print('actual saved battle resumed',pg.evaluate("()=>({tick:__g().tick,seed:__g().seed,hero:__g().heroClassOf(0),wall:__g().w.hp[__g().bastionId]})"),flush=True);assert not errs,errs;c.close()
 # A pending HEAD may not interrupt a newly opened game panel.
 state['file']='candidate.html';state['delay']=2;c,pg=context();pg.goto(url);start_requests=len(state['requests']);pg.locator('#menuUpdateBtn').tap();pg.locator('#realmBtn').tap();pg.locator('#realmOv').wait_for(state='visible');pg.wait_for_timeout(2400);assert pg.url==url and pg.locator('#realmOv').is_visible() and len([r for r in state['requests'][start_requests:] if r[0]=='GET'])==0;print('modal race blocked',flush=True);pg.locator('#realmClose').tap()
 # Start actual game while delayed preflight pending.
 state['delay']=5;start_requests=len(state['requests']);pg.locator('#menuUpdateBtn').tap();pg.locator('#defenseBtn').tap();pg.locator('#heroes [data-h=warrior]').tap();pg.wait_for_function("()=>__g()?.state==='playing'");seed=pg.evaluate("()=>__g().seed");pg.wait_for_timeout(5300);assert pg.url==url and pg.evaluate("()=>__g().seed")==seed and not pg.locator('#menuUpdateBtn').is_visible() and not any(r[0]=='GET' for r in state['requests'][start_requests:]);print('active battle race blocked',seed,pg.evaluate("()=>__g().tick"),flush=True);b.close()
