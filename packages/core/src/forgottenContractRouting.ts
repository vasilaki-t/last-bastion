import {flGridDistance,flGridCombatReach,type FlCombatGrid} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
type Candidate<ID extends string>={id:ID;p:FlPoint};
export type FlRegionalContractGuide<ID extends string>={kind:'ground';p:FlPoint}|{kind:'object'|'mob';id:ID};
type Routes={grid:FlCombatGrid;hero:FlPoint;path:(p:FlPoint,range:number,combat:boolean)=>FlPoint[]};
/** Actual reachable path cost; zero means reached only when verified. Stable source order breaks ties. */
export function flClosestContractTarget<ID extends string,T extends Candidate<ID>>(r:Routes,candidates:readonly T[],range:number,combat=false):T|undefined{
 let best:T|undefined,cost=Infinity;
 for(const q of candidates){const reached=combat?flGridCombatReach(r.grid,r.hero,q.p,range):flGridDistance(r.hero,q.p)<=range;const n=reached?0:r.path(q.p,range,combat).length;if(!reached&&!n)continue;if(n<cost){best=q;cost=n;}}
 return best;
}
export function flRegionalHuntGuide<ID extends string>(r:Routes,live:readonly Candidate<ID>[],spawns:readonly Candidate<ID>[],range:number):FlRegionalContractGuide<ID>|null{
 const mob=flClosestContractTarget(r,live,range,true);if(mob)return {kind:'mob',id:mob.id};const spawn=flClosestContractTarget(r,spawns,0);return spawn?{kind:'ground',p:spawn.p}:null;
}
export function flRegionalSupplyGuide<ID extends string>(r:Routes,ready:readonly Candidate<ID>[],nodes:readonly Candidate<ID>[]):FlRegionalContractGuide<ID>|null{
 const node=flClosestContractTarget(r,ready,1);if(node)return {kind:'object',id:node.id};const next=flClosestContractTarget(r,nodes,0);return next?{kind:'ground',p:next.p}:null;
}
