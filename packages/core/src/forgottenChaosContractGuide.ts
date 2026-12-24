import {CHAOS_LANDS_MAP as map,type ChaosLandsObjectId} from './forgottenChaosLandsMap';
import {flChaosAvailable,flChaosGates,flChaosGrid,flChaosPath,type FlChaosLandsCombatSnapshot,type FlChaosHero} from './forgottenChaosLandsCombat';
import {CHAOS_CONTRACT_BY_ID,chaosContractProgress} from './forgottenChaosLandsContracts';
import {FL_WEAPONS,type FlPoint} from './forgottenLands';
import {flGridCombatReach,flGridDistance} from './forgottenRegionalCombat';
export type ChaosContractGuide={kind:'ground';p:FlPoint}|{kind:'object'|'mob';id:ChaosLandsObjectId};
type Candidate={id:ChaosLandsObjectId;p:FlPoint};
/** Choose a reachable target by actual terrain-bound distance, not Manhattan distance.
 * A zero-length route means either already reached or unreachable; disambiguate.
 * Stable source order breaks ties. No save/quest/credit/reward changes. */
export function chaosClosestContractTarget<T extends Candidate>(s:FlChaosLandsCombatSnapshot,candidates:readonly T[],range:number,combat=false):T|undefined{
 const grid=flChaosGrid(s);let best:T|undefined,cost=Infinity;
 for(const q of candidates){
  const reached=combat?flGridCombatReach(grid,s.hero,q.p,range):flGridDistance(s.hero,q.p)<=range;
  const route=reached?0:flChaosPath(s,q.p,range,combat).length;
  if(!reached&&!route)continue;
  if(route<cost){cost=route;best=q;}
 }
 return best;
}
export function chaosContractGuide(s:FlChaosLandsCombatSnapshot,h:FlChaosHero):ChaosContractGuide|null{
 const active=s.contracts.active;if(!s.completed||!active||!CHAOS_CONTRACT_BY_ID.has(active.id))return null;
 const p=chaosContractProgress(s,h,s.contracts).find(g=>g.done<g.need);
 if(!p)return {kind:'object',id:'chaos:keeper'};
 const g=p.goal,gates=flChaosGates(s);
 if(g.kind==='hunt'){
  const range=Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range));
  const mob=chaosClosestContractTarget(s,flChaosAvailable(s).filter(m=>!m.raid&&m.kind===g.species),range,true);
  if(mob)return {kind:'mob',id:mob.id};
  const spawn=chaosClosestContractTarget(s,map.spawns.filter(m=>m.species===g.species&&(!m.gate||gates.has(m.gate))),0);
  return spawn?{kind:'ground',p:spawn.p}:null;
 }
 const nodes=map.objects.filter(o=>o.kind===g.resource&&(!o.gate||gates.has(o.gate)));
 const ready=chaosClosestContractTarget(s,nodes.filter(o=>(s.nodes[o.id]??0)<=s.tick),1);
 if(ready)return {kind:'object',id:ready.id};
 const next=chaosClosestContractTarget(s,nodes,0);return next?{kind:'ground',p:next.p}:null;
}

/** Route identity excludes ticks and unrelated combat/economy changes. Only state that
 * can change the actual destination/reachability invalidates a cached path choice. */
export function chaosContractRouteKey(s:FlChaosLandsCombatSnapshot,h:FlChaosHero):string{
 const active=s.contracts.active;if(!s.completed||!active||!CHAOS_CONTRACT_BY_ID.has(active.id))return '';
 const gates=flChaosGates(s),base=[s.hero.x,s.hero.y,[...gates].sort(),active.id];
 const p=chaosContractProgress(s,h,s.contracts).find(g=>g.done<g.need);
 if(!p)return JSON.stringify([...base,'keeper']);
 const g=p.goal;
 if(g.kind==='hunt'){
  const range=Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range));
  const targets=flChaosAvailable(s).filter(m=>!m.raid&&m.kind===g.species).map(m=>[m.id,m.p.x,m.p.y]);
  return JSON.stringify([...base,g.kind,g.species,range,targets]);
 }
 const nodes=map.objects.filter(o=>o.kind===g.resource&&(!o.gate||gates.has(o.gate))).map(o=>[o.id,(s.nodes[o.id]??0)<=s.tick]);
 return JSON.stringify([...base,g.kind,g.resource,nodes]);
}
