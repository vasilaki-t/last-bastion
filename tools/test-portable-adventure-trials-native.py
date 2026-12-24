"""Native, two independent browser profiles, explicit profile export/import.
Usage: python test-portable-adventure-trials-native.py /absolute/exact-built.html
The album/opaque world-storage sentinels are synthetic fixture data, not played
achievements or real user saves. The real menu's download, confirmation, cancel,
merge, repeated import and invalid-local behavior are exercised without game mutation.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from tempfile import TemporaryDirectory
import functools,sys,json,os
asset=Path(sys.argv[1]).resolve()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(asset.parent)));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/{asset.name}'
A='lb_fl_adventure_ledger_v1'
worlds=['lb_forgotten_lands_v1','lb_forgotten_lands_v1_backup','lb_forgotten_world_v2','lb_forgotten_world_v2_backup']
source={A:json.dumps({'v':3,'stealth':{'west':40,'center':31,'east':57},'caravan':{},'trials':{'frost-dragon':True,'crystal-defense':True}}),**{k:f'  {{"syntheticSourceWorld":{i}}}  ' for i,k in enumerate(worlds)}}
dest={A:' { "v":2, "stealth":{"west":20,"center":70}, "caravan":{"ore:aid":true} } ',**{k:f'  {{"syntheticTargetWorld":{i}}}  ' for i,k in enumerate(worlds)}}
with TemporaryDirectory() as temp,sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--disable-dev-shm-usage'])
 def openProfile(values,lang,size):
  ctx=b.new_context(viewport={'width':size[0],'height':size[1]},is_mobile=size[0]<500,has_touch=True,locale=lang,accept_downloads=True)
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(20000)
  p.add_init_script("for (const [k,v] of Object.entries("+json.dumps(values)+"))localStorage.setItem(k,v);window.__albumWrites=[];const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="+json.dumps(A)+")window.__albumWrites.push(v);return original.call(this,k,v)}")
  p.goto(url);p.locator('#masteryPanel summary').first.tap()
  assert p.locator('#profileExport').is_visible()
  return ctx,p,errors
 def snapshot(p):return p.evaluate('(ks)=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)]))',[A]+worlds)
 def choose(p,file): 
  with p.expect_file_chooser() as event: p.locator('#profileImportBtn').tap()
  event.value.set_files(str(file))
 def status(p,expected):p.wait_for_function("(s)=>document.getElementById('profileBackupStatus').textContent.includes(s)",arg=expected)
 sctx,sp,se=openProfile(source,'ru-RU',(320,568))
 hint=sp.locator('#profileBackupHint').inner_text();assert 'Альбом приключений Забытых земель' in hint and 'Сам мир Забытых земель' in hint and 'не облачная синхронизация' in hint,hint
 before=snapshot(sp)
 with sp.expect_download() as event:sp.locator('#profileExport').tap()
 path=Path(temp)/'downloaded.json';event.value.save_as(path);exported=json.loads(path.read_text())
 assert exported['format']=='last-bastion-progress' and exported['version']==1
 assert exported['sections'][A]==json.loads(source[A]) and all(k not in exported['sections'] for k in worlds)
 assert 'syntheticSourceWorld' not in path.read_text();assert snapshot(sp)==before
 assert not se,se
 dctx,dp,de=openProfile(dest,'en-US',(1280,800))
 hint=dp.locator('#profileBackupHint').inner_text();assert 'adventure album' in hint and 'world itself' in hint and 'not cloud sync' in hint,hint
 original=snapshot(dp);assert original==dest
 messages=[]
 def cancel(dialog):
  messages.append(dialog.message);dialog.dismiss()
 dp.once('dialog',cancel);choose(dp,path);status(dp,'Import cancelled.')
 assert messages and 'Adventure album' in messages[-1] and 'Forgotten Lands world' in messages[-1]
 assert snapshot(dp)==original and dp.evaluate('__albumWrites.length')==0
 def accept(dialog):
  messages.append(dialog.message);dialog.accept()
 dp.once('dialog',accept);choose(dp,path);status(dp,'Profile restored: 1 sections.')
 merged={'v':3,'stealth':{'west':20,'center':31,'east':57},'caravan':{'ore:aid':True},'trials':{'frost-dragon':True,'crystal-defense':True}}
 after=snapshot(dp);assert json.loads(after[A])==merged
 assert all(after[k]==original[k] for k in worlds) and dp.evaluate('__albumWrites.length')==1
 choose(dp,path);status(dp,'No newer progress.');assert snapshot(dp)==after and dp.evaluate('__albumWrites.length')==1
 older=Path(temp)/'older.json';older.write_text(json.dumps({'format':'last-bastion-progress','version':1,'createdAt':2,'sections':{A:{'v':1,'stealth':{'west':80}}}}))
 choose(dp,older);status(dp,'No newer progress.');assert snapshot(dp)==after and dp.evaluate('__albumWrites.length')==1
 # An older v2 album with a genuinely new medal enriches, never downgrades, v3.
 newer_v2=Path(temp)/'v2-new-medal.json';newer_v2.write_text(json.dumps({'format':'last-bastion-progress','version':1,'createdAt':3,'sections':{A:{'v':2,'stealth':{'west':19},'caravan':{'refuge:aid':True}}}}))
 dp.once('dialog',accept);choose(dp,newer_v2);status(dp,'Profile restored: 1 sections.')
 merged['stealth']['west']=19;merged['caravan']['refuge:aid']=True
 after=snapshot(dp);assert json.loads(after[A])==merged and all(after[k]==original[k] for k in worlds) and dp.evaluate('__albumWrites.length')==2
 choose(dp,newer_v2);status(dp,'No newer progress.');assert snapshot(dp)==after and dp.evaluate('__albumWrites.length')==2
 # Deliberate corrupt local fixture, not a real player record; preserve exact bytes.
 dp.evaluate("(arg)=>localStorage.setItem(arg[0],arg[1])",[A,'{"v":99,"opaqueLocalAlbum":"keep"}'])
 corrupt=snapshot(dp);writes=dp.evaluate('__albumWrites.length')
 choose(dp,path);status(dp,'Unrecognized local data');assert snapshot(dp)==corrupt and dp.evaluate('__albumWrites.length')==writes
 assert not de,de
 print('Native RU320 download and EN1280 confirmed merge: v2→v3, route minimum, trials+caravan union and v2 enrichment without downgrade, cancel/equal/older/corrupt zero writes, all four world bytes retained; no real user data.',flush=True)
 sctx.close();dctx.close();b.close()
