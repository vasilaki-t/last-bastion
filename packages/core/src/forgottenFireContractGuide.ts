import {FIRE_LANDS_MAP as map,type FireLandsObjectId} from './forgottenFireLandsMap';
import {flFireAvailable,flFireGates,flFireGrid,flFirePath,type FlFireLandsCombatSnapshot,type FlFireHero} from './forgottenFireLandsCombat';
import {FIRE_CONTRACT_BY_ID,fireContractProgress} from './forgottenFireLandsContracts';
import {FL_WEAPONS} from './forgottenLands';
import {flRegionalHuntGuide,flRegionalSupplyGuide,type FlRegionalContractGuide} from './forgottenContractRouting';
export function fireContractGuide(s:FlFireLandsCombatSnapshot,h:FlFireHero):FlRegionalContractGuide<FireLandsObjectId>|null{
 const active=s.contracts.active;if(!s.completed||!active||!FIRE_CONTRACT_BY_ID.has(active.id))return null;
 const p=fireContractProgress(s,h,s.contracts).find(v=>v.done<v.need);if(!p)return {kind:'object',id:'fire:keeper'};
 const g=p.goal,gates=flFireGates(s),r={grid:flFireGrid(s),hero:s.hero,path:(p:typeof s.hero,range:number,combat:boolean)=>flFirePath(s,p,range,combat)};
 if(g.kind==='hunt')return flRegionalHuntGuide(r,flFireAvailable(s).filter(m=>!m.raid&&m.kind===g.species),map.spawns.filter(m=>m.species===g.species&&(!m.gate||gates.has(m.gate))),Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)));
 const nodes=map.objects.filter(o=>o.kind===g.resource&&(!o.gate||gates.has(o.gate)));return flRegionalSupplyGuide(r,nodes.filter(o=>(s.nodes[o.id]??0)<=s.tick),nodes);
}
