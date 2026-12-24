import {CURSED_MARSH_MAP as map,type CursedMarshObjectId} from './forgottenCursedMarshMap';
import {flMarshAvailable,flMarshGates,flMarshGrid,flMarshPath,type FlCursedMarshCombatSnapshot,type FlMarshHero} from './forgottenCursedMarshCombat';
import {MARSH_CONTRACT_BY_ID,marshContractProgress} from './forgottenCursedMarshContracts';
import {FL_WEAPONS} from './forgottenLands';
import {flRegionalHuntGuide,flRegionalSupplyGuide,type FlRegionalContractGuide} from './forgottenContractRouting';
export function marshContractGuide(s:FlCursedMarshCombatSnapshot,h:FlMarshHero):FlRegionalContractGuide<CursedMarshObjectId>|null{
 const active=s.contracts.active;if(!s.completed||!active||!MARSH_CONTRACT_BY_ID.has(active.id))return null;
 const p=marshContractProgress(s,h,s.contracts).find(v=>v.done<v.need);if(!p)return {kind:'object',id:'marsh:keeper'};
 const g=p.goal,gates=flMarshGates(s),r={grid:flMarshGrid(s),hero:s.hero,path:(p:typeof s.hero,range:number,combat:boolean)=>flMarshPath(s,p,range,combat)};
 if(g.kind==='hunt')return flRegionalHuntGuide(r,flMarshAvailable(s).filter(m=>!m.raid&&m.kind===g.species),map.spawns.filter(m=>m.species===g.species&&(!m.gate||gates.has(m.gate))),Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)));
 const nodes=map.objects.filter(o=>o.kind===g.resource&&(!o.gate||gates.has(o.gate)));return flRegionalSupplyGuide(r,nodes.filter(o=>(s.nodes[o.id]??0)<=s.tick),nodes);
}
