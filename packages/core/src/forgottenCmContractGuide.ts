import {CRYSTAL_MINES_MAP as map,type CrystalMinesObjectId} from './forgottenCrystalMinesMap';
import {flCmAvailable,flCmGates,flCmGrid,flCmPath,type FlCrystalMinesCombatSnapshot,type FlCmHero} from './forgottenCrystalMinesCombat';
import {CM_CONTRACT_BY_ID,cmContractProgress} from './forgottenCrystalMinesContracts';
import {FL_WEAPONS} from './forgottenLands';
import {flRegionalHuntGuide,flRegionalSupplyGuide,type FlRegionalContractGuide} from './forgottenContractRouting';
export function cmContractGuide(s:FlCrystalMinesCombatSnapshot,h:FlCmHero):FlRegionalContractGuide<CrystalMinesObjectId>|null{
 const active=s.contracts.active;if(!s.completed||!active||!CM_CONTRACT_BY_ID.has(active.id))return null;
 const p=cmContractProgress(s,h,s.contracts).find(v=>v.done<v.need);if(!p)return {kind:'object',id:'crystal:keeper'};
 const g=p.goal,gates=flCmGates(s),r={grid:flCmGrid(s),hero:s.hero,path:(p:typeof s.hero,range:number,combat:boolean)=>flCmPath(s,p,range,combat)};
 if(g.kind==='hunt')return flRegionalHuntGuide(r,flCmAvailable(s).filter(m=>!m.raid&&m.kind===g.species),map.spawns.filter(m=>m.species===g.species&&(!m.gate||gates.has(m.gate))),Math.max(1,...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)));
 const nodes=map.objects.filter(o=>o.kind==='ore'&&(!o.gate||gates.has(o.gate)));return flRegionalSupplyGuide(r,nodes.filter(o=>(s.nodes[o.id]??0)<=s.tick),nodes);
}
