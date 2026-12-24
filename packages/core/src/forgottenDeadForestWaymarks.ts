/** Outbound waymarks use existing region geometry and the existing Return cooldown.
 * No discovery, kill, resource, quest, or persistence schema is changed. */
import {DEAD_FOREST_MAP as map} from './forgottenDeadForestMap';
import {FL_DF_COMBAT_ADAPTER,dfId,flDfAvailable,flDfGates,flDfGrid,flDfPath,DF_MOBS,type FlDeadForestCombatSnapshot,type FlDfHero} from './forgottenDeadForestCombat';
import {flDfMissionValid} from './forgottenDeadForestMissions';
import {flDfBridgeSeal,validateFlDfLandmarks} from './forgottenDeadForestLandmarks';
import {flPetValid} from './forgottenPetEquipment';
import {flGridDistance as dist} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export const DF_WAYMARKS=[
 {id:'west',p:{x:8,y:8},ru:'Север западной переправы',en:'West crossing · north bank'},
 {id:'center',p:{x:24,y:9},ru:'Север средней переправы',en:'Central crossing · north bank'},
 {id:'east',p:{x:38,y:11},ru:'Север восточной переправы',en:'East crossing · north bank'}
] as const;
export type DfWaymark=typeof DF_WAYMARKS[number]['id'];
export type DfWaymarkStatus='ready'|'story'|'crossings'|'bell'|'portal'|'raid'|'cooldown'|'departure'|'danger'|'blocked';
const portal=map.objects.find(o=>o.id===dfId('portal'))!.p;
const danger=(s:FlDeadForestCombatSnapshot,p:FlPoint)=>flDfAvailable(s).some(m=>dist(m.p,p)<=Math.max(2,DF_MOBS[m.kind].range));
export function flDfWaymarkStatus(s:FlDeadForestCombatSnapshot,h:FlDfHero,id:DfWaymark):DfWaymarkStatus{
 const mark=DF_WAYMARKS.find(m=>m.id===id);if(!mark)return 'blocked';
 if(!FL_DF_COMBAT_ADAPTER.entClaimed(s)||!flDfMissionValid(s))return 'story';
 if(!validateFlDfLandmarks(s.landmarks,flDfGates(s))||!flDfBridgeSeal(s.landmarks))return 'crossings';
 if(!flPetValid(h.pet,true)||h.pet?.gear!=='trailBell'||!h.pet.upgrades.includes('trailBell'))return 'bell';
 if(!s.claimed.includes(dfId('portal')))return 'portal';
 if(s.raidActive)return 'raid';
 if(h.returnCd!==0)return 'cooldown';
 if(dist(s.hero,map.home)>1&&dist(s.hero,portal)>1)return 'departure';
 const g=flDfGrid(s);
 if(!g.walkable(s.hero)||!g.walkable(mark.p)||!flDfPath(s,mark.p).length)return 'blocked';
 if(!(h.hp>0)||danger(s,s.hero)||danger(s,mark.p))return 'danger';
 return 'ready';
}
export function flDfFollowTrail(s:FlDeadForestCombatSnapshot,h:FlDfHero,id:DfWaymark):boolean{
 if(flDfWaymarkStatus(s,h,id)!=='ready')return false;
 s.hero={...DF_WAYMARKS.find(m=>m.id===id)!.p};h.returnCd=45;
 return true;
}
