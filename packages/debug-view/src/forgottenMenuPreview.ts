import {FL_CHAOS_COMBAT_ADAPTER} from '../../core/src/forgottenChaosLandsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../../core/src/forgottenFireLandsCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../../core/src/forgottenFrostMountainsCombat';
import {FL_DF_COMBAT_ADAPTER} from '../../core/src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../../core/src/forgottenCrystalMinesCombat';
import {flOpenRebirthStorage,flRebirthActive,flRebirthCycle} from '../../core/src/forgottenRebirthWorld';
import {FL_MARSH_COMBAT_ADAPTER} from '../../core/src/forgottenCursedMarshCombat';
import type {FlStorage} from '../../core/src/forgottenWorldStorage';
import {flLevel,FL_QUESTS} from '../../core/src/forgottenLands';
/** Menu uses the exact same read-only seven-region storage opener as the play button.
 * An invalid v2 must never be represented as a stale v1 run. */
export function forgottenMenuPreview(storage:FlStorage){
 const opened=flOpenRebirthStorage(storage,FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER);
 if(!opened.ok)return {kind:opened.reason} as const;
 const {world,source}=opened.session,w=flRebirthActive(world),level=flLevel(w.hero),cycle=flRebirthCycle(world);
 if(w.activeRegion==='chaos'&&w.regions.chaos)return {kind:'resume',region:'chaos',level,stage:w.regions.chaos.stage,total:5,source,cycle} as const;
 if(w.activeRegion==='fire'&&w.regions.fire)return {kind:'resume',region:'fire',level,stage:w.regions.fire.stage,total:5,source,cycle} as const;
 if(w.activeRegion==='winter'&&w.regions.winter)return {kind:'resume',region:'winter',level,stage:w.regions.winter.stage,total:5,source,cycle} as const;
 if(w.activeRegion==='marsh'&&w.regions.marsh)return {kind:'resume',region:'marsh',level,stage:w.regions.marsh.stage,total:5,source,cycle} as const;
 if(w.activeRegion==='crystal'&&w.regions.crystal)return {kind:'resume',region:'crystal',level,stage:w.regions.crystal.stage,total:5,source,cycle} as const;
 if(w.activeRegion==='deadforest'&&w.regions.deadforest)return {kind:'resume',region:'deadforest',level,stage:w.regions.deadforest.stage,total:5,source,cycle} as const;
 return {kind:'resume',region:'green',level,stage:w.regions.green.quest,total:FL_QUESTS.length,source,cycle} as const;
}
