import {FROST_MOUNTAINS_MAP as map,type FrostMountainsObjectId} from './forgottenFrostMountainsMap';
import {flFrostAvailable,flFrostGates,flFrostGrid,flFrostPath,type FlFrostMountainsCombatSnapshot,type FlFrostHero} from './forgottenFrostMountainsCombat';
import {FROST_CONTRACT_BY_ID,frostContractProgress} from './forgottenFrostMountainsContracts';
import {FL_WEAPONS,type FlPoint} from './forgottenLands';
import {flGridCombatReach,flGridDistance} from './forgottenRegionalCombat';
export type FrostContractGuide={kind:'ground';p:FlPoint}|{kind:'object'|'mob';id:FrostMountainsObjectId};
type Candidate={id:FrostMountainsObjectId;p:FlPoint};
/** Choose a reachable target by actual terrain-bound distance, not Manhattan distance.
 * A zero-length route means either already reached or unreachable; disambiguate.
 * Stable source order breaks ties. No save/quest/credit/reward changes. */
export function frostClosestContractTarget<T extends Candidate>(s:FlFrostMountainsCombatSnapshot,candidates:readonly T[],range:number,combat=false):T|undefined{
 const grid=flFrostGrid(s);let best:T|undefined,cost=Infinity;
 for(const q of candidates){
  const reached=combat?flGridCombatReach(grid,s.hero,q.p,range):flGridDistance(s.hero,q.p)<=range;
  const route=reached?0:flFrostPath(s,q.p,range,combat).length;
  if(!reached&&!route)continue;
  if(route<cost){cost=route;best=q;}
 }
 return best;
}
export function frostContractGuide(s:FlFrostMountainsCombatSnapshot,h:FlFrostHero):FrostContractGuide|null{
 const active=s.contracts.active;if(!s.completed||!active||!FROST_CONTRACT_BY_ID.has(active.id))return null;
 const p=frostContractProgress(s,h,s.contracts).find(g=>g.done<g.need);
 if(!p)return {kind:'object',id:'frost:keeper'};
 const g=p.goal,gates=flFrostGates(s);
 if(g.kind==='hunt'){
  const range=Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range));
  const mob=frostClosestContractTarget(s,flFrostAvailable(s).filter(m=>!m.raid&&m.kind===g.species),range,true);
  if(mob)return {kind:'mob',id:mob.id};
  const spawn=frostClosestContractTarget(s,map.spawns.filter(m=>m.species===g.species&&(!m.gate||gates.has(m.gate))),0);
  return spawn?{kind:'ground',p:spawn.p}:null;
 }
 const nodes=map.objects.filter(o=>o.kind===g.resource&&(!o.gate||gates.has(o.gate)));
 const ready=frostClosestContractTarget(s,nodes.filter(o=>(s.nodes[o.id]??0)<=s.tick),1);
 if(ready)return {kind:'object',id:ready.id};
 const next=frostClosestContractTarget(s,nodes,0);return next?{kind:'ground',p:next.p}:null;
}
