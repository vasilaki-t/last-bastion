## research/restore-v4-green.ts

```ts
import fs from 'node:fs';
import * as G from '../packages/core/src/forgottenLands';
import * as DF from '../packages/core/src/forgottenDeadForestCombat';
import * as CM from '../packages/core/src/forgottenCrystalMinesCombat';
import * as M from '../packages/core/src/forgottenCursedMarshCombat';
import * as W from '../packages/core/src/forgottenFrostMountainsCombat';
import * as F from '../packages/core/src/forgottenFireLandsCombat';
import * as K from '../packages/core/src/forgottenChaosLandsCombat';
import {DEAD_FOREST_MAP} from '../packages/core/src/forgottenDeadForestMap';
import {CRYSTAL_MINES_MAP} from '../packages/core/src/forgottenCrystalMinesMap';
import {CURSED_MARSH_MAP} from '../packages/core/src/forgottenCursedMarshMap';
import {FROST_MOUNTAINS_MAP} from '../packages/core/src/forgottenFrostMountainsMap';
import {FIRE_LANDS_MAP} from '../packages/core/src/forgottenFireLandsMap';
import {CHAOS_LANDS_MAP} from '../packages/core/src/forgottenChaosLandsMap';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../packages/core/src/forgottenRebirthWorld';
import {flGridPath} from '../packages/core/src/forgottenRegionalCombat';
import {flRestoreChaosWorldGreen} from '../packages/core/src/forgottenChaosWorld';
const adapters=[DF.FL_DF_COMBAT_ADAPTER,CM.FL_CM_COMBAT_ADAPTER,M.FL_MARSH_COMBAT_ADAPTER,W.FL_FROST_COMBAT_ADAPTER,F.FL_FIRE_COMBAT_ADAPTER,K.FL_CHAOS_COMBAT_ADAPTER] as const;
let w=flReadRebirthWorld(fs.readFileSync('packages/core/test/fixtures/natural-chaos-complete-v4-old.json','utf8'),...adapters)!;
const regions=[
 ['chaos',K.flChaosGrid,K.flChaosMove,CHAOS_LANDS_MAP.home,'fire'],
 ['fire',F.flFireGrid,F.flFireMove,FIRE_LANDS_MAP.home,'winter'],
 ['winter',W.flFrostGrid,W.flFrostMove,FROST_MOUNTAINS_MAP.home,'marsh'],
 ['marsh',M.flMarshGrid,M.flMarshMove,CURSED_MARSH_MAP.home,'crystal'],
 ['crystal',CM.flCmGrid,CM.flCmMove,CRYSTAL_MINES_MAP.home,'deadforest'],
 ['deadforest',DF.flDfGrid,DF.flDfMove,DEAD_FOREST_MAP.home,'green']
] as const;
for(const [id,grid,move,home,next] of regions){
 const active=flRebirthActive(w),s=structuredClone(active.regions[id]),h=structuredClone(active.hero);
 if(active.activeRegion!==id||!s)throw Error('wrong active');
 for(const p of flGridPath((grid as any)(s),(s as any).hero,home,1))if(!(move as any)(s,p))throw Error('walk fail');
 const t=flPrepareRebirthCandidate(w,w.revision,{region:id,local:s,hero:h} as any,next,...adapters);if(!t.ok)throw Error(t.reason);w=t.world;
 if(!flReadRebirthWorld(JSON.stringify(w),...adapters))throw Error('invalid after travel');
}
const a=flRebirthActive(w),s=flRestoreChaosWorldGreen(a,...adapters)!;
for(const p of G.flPath(s,s.hero,{x:24,y:20},1))if(!G.flMove(s,p))throw Error('scout walk');
const t=flPrepareRebirthCandidate(w,w.revision,{region:'green',state:s,pet:a.hero.pet},undefined,...adapters);if(!t.ok)throw Error(t.reason);w=t.world;if(!flReadRebirthWorld(JSON.stringify(w),...adapters))throw Error('invalid green');
fs.writeFileSync('research/natural-v4-green-caravan.json',JSON.stringify(w));
console.log('actual canonical v4 natural travel and Scout',w.v,flRebirthActive(w).activeRegion,s.hero,s.slots,s.kills.king);

```

## tools/test-eastwood-caravan-v4-native.py

```python
"""Actual natural v4 travelled from Chaos through all regions to Scout by core legal capture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import json,os
ROOT=Path(__file__).resolve().parents[1];raw=(ROOT/'research/natural-v4-green-caravan.json').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':390,'height':844},locale='ru-RU',is_mobile=True,has_touch=True).new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_default_timeout(30000)
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}));if(!localStorage.getItem('lb_forgotten_world_v2'))localStorage.setItem('lb_forgotten_world_v2',"+json.dumps(raw)+")")
 t=datetime(2026,1,1,tzinfo=timezone.utc);pg.clock.install(time=t);pg.clock.pause_at(t+timedelta(seconds=1));pg.goto((ROOT/'dist/debug-view.html').as_uri());pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible')
 def host():return pg.evaluate('()=>JSON.stringify(__fl())')
 def sav():return pg.evaluate("()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes('forgotten'))))")
 pg.locator('#flWorld [data-panel=journal]').click();pg.locator('[data-act=caravanstart]').click();wrap=pg.locator('.eastCaravan');wrap.wait_for()
 orig,saved=host(),sav();state=json.loads(orig);assert state['unlockedSlots']==5
 pos=lambda:json.loads(wrap.get_attribute('data-hero'))
 initial=pos();wrap.locator('[data-ec-dir="1,0"]').click();pg.clock.run_for(300);moved=pos();assert moved=={'x':initial['x']+1,'y':initial['y']},(initial,moved)
 # Genuine tap on visible adjacent legal terrain. Camera follows hero; renderer cell math matching.
 cv=wrap.locator('[data-ec-map]');rect=cv.bounding_box();cx=max(0,min(58-17,moved['x']-17//2));cy=max(0,min(34-11,moved['y']-11//2));goal={'x':moved['x'],'y':moved['y']+1};cv.tap(position={'x':(goal['x']-cx+.5)*rect['width']/17,'y':(goal['y']-cy+.5)*rect['height']/11});pg.clock.run_for(600);assert pos()==goal,(pos(),goal)
 assert host()==orig and sav()==saved
 wrap.locator('[data-ec-action=exit]').click();assert host()==orig and sav()==saved
 pg.locator('[data-act=caravanstart]').click();pg.clock.run_for(1200);assert host()==orig and sav()==saved
 pg.reload();pg.locator('#forgottenBtn').click();pg.locator('#flWorld').wait_for(state='visible');assert not wrap.is_visible()
 actual=host();after=sav();print('reload host',actual==orig,'storage',after==saved,flush=True)
 if actual!=orig:print('host semantic diff',[(k,v,json.loads(actual).get(k)) for k,v in json.loads(orig).items() if json.loads(actual).get(k)!=v],flush=True)
 if after!=saved:print('save diff',[(k,len(v),len(json.loads(after).get(k,''))) for k,v in json.loads(saved).items() if json.loads(after).get(k)!=v],flush=True)
 assert actual==orig and after==saved
 assert not errors,errors
 print('PASS actual v4 five slot natural migrated hero; Dpad and map tap; retry-abandon-reload exact primary, backup and hero. No page errors.')
 b.close()

```
