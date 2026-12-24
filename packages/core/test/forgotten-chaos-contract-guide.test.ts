import {expect,it} from 'vitest';
import fs from 'node:fs';
import {CHAOS_LANDS_MAP as map} from '../src/forgottenChaosLandsMap';
import {flCreateChaosLands,flChaosPath,flChaosGrid,flReadChaosLands} from '../src/forgottenChaosLandsCombat';
import {chaosClosestContractTarget,chaosContractGuide} from '../src/forgottenChaosContractGuide';
import {CHAOS_CONTRACTS} from '../src/forgottenChaosLandsContracts';
it('uses actual Chaos bridge route: ore2 appears closer but costs 42 steps versus ore1 only 34; timber route also shorter',()=>{
 const s=flCreateChaosLands();s.claimed=['chaos:secretGate','chaos:bossGate'];
 for(const [p,resource,wrong,right,oldCost,newCost] of [[{x:38,y:5},'ore','chaos:ore2','chaos:ore1',42,34],[{x:31,y:2},'wood','chaos:wood2','chaos:wood1',48,42]] as const){
  s.hero={...p};const nodes=map.objects.filter(o=>o.kind===resource);const bad=nodes.find(o=>o.id===wrong)!;
  expect(flChaosPath(s,bad.p,1)).toHaveLength(oldCost);const result=chaosClosestContractTarget(s,nodes,1)!;expect(result.id).toBe(right);expect(flChaosPath(s,result.p,1)).toHaveLength(newCost);
 }
 const node=map.objects.find(o=>o.id==='chaos:ore1')!;s.hero={...node.p};expect(chaosClosestContractTarget(s,[node],1)?.id).toBe(node.id);
 const offmap={id:'chaos:fake' as const,p:{x:-100,y:-100}};expect(chaosClosestContractTarget(s,[offmap],1)).toBeUndefined();
});
it('actual completed native save: selects ready shortest ore, skips cooldown and raids, returns keeper only when satisfied',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8'));
 const s=flReadChaosLands(raw.regions.chaos)!,h=raw.hero;expect(s.completed).toBe(true);
 const q=CHAOS_CONTRACTS.find(q=>q.id==='chaos:v1:ore-2')!;s.contracts.active={id:q.id,startKills:{}};h.ore=0;s.tick=Math.max(s.tick,...Object.values(s.nodes).map(n=>n??0));s.hero={x:38,y:5};
 expect(chaosContractGuide(s,h)).toEqual({kind:'object',id:'chaos:ore1'});
 s.nodes['chaos:ore1']=s.tick+90;expect(chaosContractGuide(s,h)).toEqual({kind:'object',id:'chaos:ore2'});
 for(const o of map.objects.filter(o=>o.kind==='ore'))s.nodes[o.id]=s.tick+90;
 expect(chaosContractGuide(s,h)?.kind).toBe('ground');h.ore=2;expect(chaosContractGuide(s,h)).toEqual({kind:'object',id:'chaos:keeper'});
 const hunt=CHAOS_CONTRACTS.find(q=>q.id==='chaos:v1:h-voidBoar-3')!;s.contracts.active={id:hunt.id,startKills:{voidBoar:s.kills.voidBoar}};
 const existing=s.mobs.find(m=>m.kind==='voidBoar')!;s.mobs.push({...existing,id:'chaos:raid:0:1',raid:true,p:{...s.hero},hp:1});const target=chaosContractGuide(s,h);expect(target?.kind).toBe('mob');if(target?.kind==='mob')expect(target.id.startsWith('chaos:raid')).toBe(false);
});
