/** Read-only optional world objective. Does not mutate progress, unlock, award stats or persist medals. */
import {FL_REGIONS} from './forgottenLands';
import {FL_GREEN_CONTRACTS} from './forgottenLandsContracts';
import {DF_CONTRACTS} from './forgottenDeadForestContracts';
import {CM_CONTRACTS} from './forgottenCrystalMinesContracts';
import {MARSH_CONTRACTS} from './forgottenCursedMarshContracts';
import {FROST_CONTRACTS} from './forgottenFrostMountainsContracts';
import {FIRE_CONTRACTS} from './forgottenFireLandsContracts';
import {CHAOS_CONTRACTS} from './forgottenChaosLandsContracts';
import {FL_DF_COMBAT_ADAPTER} from './forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from './forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from './forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from './forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from './forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from './forgottenChaosLandsCombat';
import {flReadRebirthWorld,flRebirthActive,flRebirthCycle,FL_REBIRTH_HISTORY_LIMIT} from './forgottenRebirthWorld';
import type {FlChaosRegion} from './forgottenChaosWorld';

const adapters=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
const regions=FL_REGIONS;
const totals:Record<FlChaosRegion,number>={green:FL_GREEN_CONTRACTS.length,deadforest:DF_CONTRACTS.length,crystal:CM_CONTRACTS.length,marsh:MARSH_CONTRACTS.length,winter:FROST_CONTRACTS.length,fire:FIRE_CONTRACTS.length,chaos:CHAOS_CONTRACTS.length};
export const FL_PASSPORT_MEDAL={id:'expedition:sevenRegions',ru:'Следопыт семи земель',en:'Seven Lands Pathfinder'} as const;
export type FlPassportRow={id:FlChaosRegion;ru:string;en:string;visited:boolean;storyCompleted:boolean;claimed:number;total:number;stamp:boolean};
export type FlPassportArchive={cycle:string;contracts:number;stamps:number;medal:boolean};
export type FlExpeditionPassport={cycle:string;current:{rows:FlPassportRow[];contracts:number;total:number;stamps:number;medal:boolean;nextVisited:FlChaosRegion|null};archive:{limit:number;records:FlPassportArchive[];unverifiedRecords:number;contracts:number;medals:number}};
/** Parse through exact deployed world reader (including Green-only migration); no direct raw flags or external IDs trusted.
 * Archive reports only retained recent records, never a lifetime total.
 */
export function flReadExpeditionPassport(raw:string|null):FlExpeditionPassport|null{
 const world=flReadRebirthWorld(raw,...adapters);if(!world)return null;
 const active=flRebirthActive(world);
 const rows:FlPassportRow[]=regions.map(r=>{
  const id=r.id as FlChaosRegion,local=active.regions[id],claimed=local?.contracts.claimed.length??0;
  return {id,ru:r.name,en:r.en,visited:!!local,storyCompleted:local?.completed===true,claimed,total:totals[id],stamp:claimed>0};
 });
 const current={rows,contracts:rows.reduce((n,r)=>n+r.claimed,0),total:rows.reduce((n,r)=>n+r.total,0),stamps:rows.filter(r=>r.stamp).length,medal:rows.every(r=>r.stamp),nextVisited:rows.find(r=>r.visited&&r.storyCompleted&&!r.stamp)?.id??null};
 const records:FlPassportArchive[]=[];let unverifiedRecords=0;
 // v4 storage validates history structurally. Cross-check old numeric counts against exact catalogs too.
 if(world.v===4)for(const r of world.history.recent){
  const counts=regions.map(z=>r.regions[z.id].contracts);
  if(counts.some((n,i)=>!Number.isInteger(n)||n<0||n>totals[regions[i].id])){unverifiedRecords++;continue;}
  const stamps=counts.filter(n=>n>0).length;records.push({cycle:r.cycle,contracts:counts.reduce((a,b)=>a+b,0),stamps,medal:stamps===regions.length});
 }
 return {cycle:flRebirthCycle(world),current,archive:{limit:FL_REBIRTH_HISTORY_LIMIT,records,unverifiedRecords,contracts:records.reduce((n,r)=>n+r.contracts,0),medals:records.filter(r=>r.medal).length}};
}
