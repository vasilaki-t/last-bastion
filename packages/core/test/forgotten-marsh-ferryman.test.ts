import {expect,it} from 'vitest';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {MARSH_FERRY_REWARD,MARSH_FERRY_STEPS,flMarshFerrymanGoal,flMarshFerrymanNear} from '../src/forgottenMarshFerryman';
import {CURSED_MARSH_MAP as map,type CursedMarshGate} from '../src/forgottenCursedMarshMap';
import {flCreateCursedMarsh,flReadCursedMarsh,flMarshMove,flMarshPath,flMarshFerryman,flMarshGates,FL_MARSH_COMBAT_ADAPTER,flCursedMarshPreservesProgress} from '../src/forgottenCursedMarshCombat';
import {flGridPath} from '../src/forgottenRegionalCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {marshContractAccept,marshContractBoard} from '../src/forgottenCursedMarshContracts';
const adapters=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
const hashes=['8b07bede473c81ca60c0d956e99060cecc76b7c8e9243bf4c37e514c5d5f7c07','bc0a113e52d7e5eae38444636c6c5927908704d936b7918d9adf1359ff972236','3e3d4f3b75408f3a7e013460bfb4a60c4120a29a03d28b4cdee45d06aab018d7','bf7316d7cbbc15fd419436bd0e0fd727dbc0e5e7e7ffe568e393c377c1386dee'];
it('all terrain, root obstacles, bridge links and gate walkability unchanged from release 247; real secret route and return exist',()=>{
 expect(map.sites).toHaveLength(8);expect(map.objects).toHaveLength(19);expect(map.spawns).toHaveLength(20);
 expect(map.optionalSites).toHaveLength(2);for(const o of map.optionalSites){expect(map.terrain(o.p)).toBe('grass');expect([...map.objects,...map.sites,...map.spawns].some(q=>q.p.x===o.p.x&&q.p.y===o.p.y)).toBe(false);}
 for(let i=0;i<4;i++){const gates=new Set<CursedMarshGate>();if(i&1)gates.add('crypt');if(i&2)gates.add('necromancer');const grid={width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)};
 const raw=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>{const p={x,y};return [map.terrain(p),map.walkable(p,gates),map.trunk(p),map.bridgeLinks(p)];}));
 expect(createHash('sha256').update(JSON.stringify(raw)).digest('hex')).toBe(hashes[i]);
 const points=[map.home,map.sites.find(o=>o.id==='marsh:village')!.p,...map.optionalSites.map(o=>o.p),map.home];
 expect(points.slice(1).map((p,n)=>flGridPath(grid,points[n],p,0).length)).toEqual([21,7,6,30]);
 }
});
for(const fixture of ['natural-chaos-complete-v3.json','natural-chaos-complete-v4-old.json'])it('real ordered clue steps, exact reward, old save and atomic travel '+fixture,()=>{
 const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/'+fixture,import.meta.url),'utf8'),...adapters)!;const active=flRebirthActive(w);active.activeRegion='marsh';
 const s=structuredClone(active.regions.marsh!),h=structuredClone(active.hero);
 expect(s.ferryman).toBe(0);expect(flMarshFerrymanGoal(s)?.id).toBe('marsh:village');
 expect(marshContractAccept(s,s.contracts,marshContractBoard(s,s.contracts)[0].id)).toBe(true);
 const old=structuredClone(s),before={gold:h.gold,xp:h.xp,crystals:h.crystals};
 expect(flMarshFerryman(s,h,'marsh:ferryCache')).toBe(false);
 for(let i=0;i<3;i++){const id=MARSH_FERRY_STEPS[i].id,p=[...map.sites,...map.optionalSites].find(o=>o.id===id)!.p;
 for(const q of flMarshPath(s,p,i===0?1:0))expect(flMarshMove(s,q)).toBe(true);
 expect(s.ferryman).toBe(i);expect(flMarshFerrymanNear(s,id,flMarshGates(s))).toBe(true);if(i>0)expect(s.hero).toEqual(p);
 expect(flMarshFerryman(s,h,id)).toBe(true);expect(flMarshFerryman(s,h,id)).toBe(false);expect(s.ferryman).toBe(i+1);
 expect(flReadCursedMarsh(s)).toEqual(s);if(i<2)expect({gold:h.gold,xp:h.xp,crystals:h.crystals}).toEqual(before);
 }
 expect(flMarshFerrymanGoal(s)).toBeNull();expect({gold:h.gold-before.gold,xp:h.xp-before.xp,crystals:h.crystals-before.crystals}).toEqual(MARSH_FERRY_REWARD);
 expect(s.remedy).toEqual(old.remedy);expect(s.claimed).toEqual(old.claimed);expect(s.kills).toEqual(old.kills);expect(s.nodes).toEqual(old.nodes);expect(s.contracts).toEqual(old.contracts);expect(s.stage).toEqual(old.stage);
 for(const q of flMarshPath(s,map.home))expect(flMarshMove(s,q)).toBe(true);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'marsh',local:s,hero:h},'crystal',...adapters);if(!out.ok)throw Error(out.reason);
 const a=flRebirthActive(out.world),reload=flReadRebirthWorld(JSON.stringify(out.world),...adapters)!;const back=flPrepareRebirthCandidate(reload,reload.revision,{region:'crystal',local:a.regions.crystal!,hero:h},'marsh',...adapters);if(!back.ok)throw Error(back.reason);
 const local=flRebirthActive(back.world).regions.marsh!;expect(local.ferryman).toBe(3);expect(local.contracts).toEqual(old.contracts);expect(flMarshFerryman(local,h,'marsh:ferryCache')).toBe(false);expect(flCursedMarshPreservesProgress(local,{...local,ferryman:0})).toBe(false);expect(flPrepareRebirthCandidate(back.world,back.world.revision,{region:'marsh',local:{...local,ferryman:0},hero:h},undefined,...adapters)).toEqual({ok:false,reason:'invalid'});
 if(w.v===4&&back.world.v===4)expect(back.world.history).toEqual(w.history);
});
it('strict missing migration; malformed/pre-story stages and future secrets refused',()=>{
 const s=flCreateCursedMarsh(),{ferryman,...old}=s;expect(flReadCursedMarsh(old)?.ferryman).toBe(0);
 for(const v of [null,-1,1,2,3,4,{},'1',1.5])expect(flReadCursedMarsh({...old,ferryman:v})).toBeNull();
 expect(flMarshFerrymanGoal(s)).toBeNull();
});
