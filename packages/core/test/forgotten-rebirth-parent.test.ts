import {expect,it} from 'vitest';
import fs from 'node:fs';
import {forgottenMenuPreview} from '../../debug-view/src/forgottenMenuPreview';
import {flOpenRebirthStorage,flCommitRebirthStorage,flPreviewRebirth,flRebirthActive,flRebirthCycle,flRebirthGreenTravelSession} from '../src/forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY} from '../src/forgottenWorldStorage';
const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
it('real completed #212 v3 preview/cancel is read-only, explicit v4 commits and resumes new Green/cycle 1',()=>{
 const seed=fs.readFileSync(new URL('./fixtures/natural-chaos-v3.json',import.meta.url),'utf8'),data=new Map([[FORGOTTEN_WORLD_SAVE_KEY,seed],[FL_WORLD_BACKUP_KEY,seed]]);
 let writes=0;const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{writes++;data.set(k,v);}};
 expect(forgottenMenuPreview(store)).toMatchObject({kind:'resume',region:'chaos',stage:5,cycle:'0'});
 const opened=flOpenRebirthStorage(store,...a);if(!opened.ok)throw Error(opened.reason);
 const lease=opened.session,p=flPreviewRebirth(lease.world,'resolve',...a)!;expect(p).not.toBeNull();
 expect(writes).toBe(0);expect(data.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(seed);expect(data.get(FL_WORLD_BACKUP_KEY)).toBe(seed); // cancel
 const next=flCommitRebirthStorage(store,lease,p.revision,{region:'rebirth',confirm:true,revision:p.revision,boon:p.boon,backupRaw:p.backupRaw},undefined,...a);if(!next.ok)throw Error(next.reason);
 expect(forgottenMenuPreview(store)).toMatchObject({kind:'resume',region:'green',stage:0,cycle:'1'});
 expect(flRebirthCycle(next.session.world)).toBe('1');expect(flRebirthActive(next.session.world).hero.unlockedSlots).toBe(1);expect(flRebirthGreenTravelSession(store,next.session,null,...a)).toBe(next.session);
 const reopened=flOpenRebirthStorage(store,...a);if(!reopened.ok)throw Error(reopened.reason);expect(reopened.session.world).toEqual(next.session.world);
});
