import {FL_DF_COMBAT_ADAPTER} from '../../core/src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../../core/src/forgottenCrystalMinesCombat';
import {flOpenCrystalStorage} from '../../core/src/forgottenCrystalStorage';
import type {FlStorage} from '../../core/src/forgottenWorldStorage';
import {flLevel,FL_QUESTS} from '../../core/src/forgottenLands';
/** Menu uses the exact same read-only three-region storage opener as the play button.
 * An invalid v2 must never be represented as a stale v1 run. */
export function forgottenMenuPreview(storage:FlStorage){
 const opened=flOpenCrystalStorage(storage,FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER);
 if(!opened.ok)return {kind:opened.reason} as const;
 const {world:w,source}=opened.session,level=flLevel(w.hero);
 if(w.activeRegion==='crystal'&&w.regions.crystal)return {kind:'resume',region:'crystal',level,stage:w.regions.crystal.stage,total:5,source} as const;
 if(w.activeRegion==='deadforest'&&w.regions.deadforest)return {kind:'resume',region:'deadforest',level,stage:w.regions.deadforest.stage,total:5,source} as const;
 return {kind:'resume',region:'green',level,stage:w.regions.green.quest,total:FL_QUESTS.length,source} as const;
}
