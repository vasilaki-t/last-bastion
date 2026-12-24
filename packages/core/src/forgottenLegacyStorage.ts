import {FORGOTTEN_SAVE_KEY,newForgottenLands,readForgottenLands,serializeForgottenLands,type FlState} from './forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from './forgottenWorldSave';
import {FL_LEGACY_BACKUP_KEY,FL_WORLD_BACKUP_KEY,type FlStorage,type FlStorageOpen} from './forgottenWorldStorage';

export type FlLegacyLease={primaryRaw:string|null;backupRaw:string|null};
/** Use the exact read-only opener decision; never start a fresh hero after invalid or unavailable storage. */
export function flLegacyStart(opened:FlStorageOpen<unknown>):{state:FlState;lease:FlLegacyLease;recovered:boolean}|null{
 if(!opened.ok)return opened.reason==='empty'?{state:newForgottenLands(),lease:{primaryRaw:null,backupRaw:null},recovered:false}:null;
 const s=opened.session;if(s.source!=='v1-primary'&&s.source!=='v1-backup')return null;
 const recovered=s.source==='v1-backup',state=readForgottenLands(recovered?s.legacyBackupRaw:s.legacyRaw);
 return state?{state,lease:{primaryRaw:s.legacyRaw,backupRaw:s.legacyBackupRaw},recovered}:null;
}
type Result={ok:true;lease:FlLegacyLease}|{ok:false;reason:'conflict'|'write'|'invalid';retryLease?:FlLegacyLease};
const unchanged=(s:FlStorage,l:FlLegacyLease)=>s.getItem(FORGOTTEN_WORLD_SAVE_KEY)===null&&s.getItem(FL_WORLD_BACKUP_KEY)===null&&s.getItem(FORGOTTEN_SAVE_KEY)===l.primaryRaw&&s.getItem(FL_LEGACY_BACKUP_KEY)===l.backupRaw;
/** Legacy autosave fence: preserve the only valid backup before repairing a missing/corrupt primary. */
export function flCommitLegacyGreen(storage:FlStorage,lease:FlLegacyLease,state:FlState):Result{
 let expected={...lease};
 try{
  if(!unchanged(storage,expected))return {ok:false,reason:'conflict'};
  const next=serializeForgottenLands(state);if(!readForgottenLands(next))return {ok:false,reason:'invalid'};
  // Only a validated old primary can replace the backup. A recovery from backup never erases it first.
  if(expected.primaryRaw!==null&&readForgottenLands(expected.primaryRaw)&&expected.backupRaw!==expected.primaryRaw){
   storage.setItem(FL_LEGACY_BACKUP_KEY,expected.primaryRaw);expected={...expected,backupRaw:expected.primaryRaw};
   if(!unchanged(storage,expected))return {ok:false,reason:'conflict'};
  }
  try{storage.setItem(FORGOTTEN_SAVE_KEY,next);}catch{
   return unchanged(storage,expected)?{ok:false,reason:'write',retryLease:expected}:{ok:false,reason:'conflict'};
  }
  const saved={...expected,primaryRaw:next};return unchanged(storage,saved)?{ok:true,lease:saved}:{ok:false,reason:'conflict'};
 }catch{return {ok:false,reason:'write'};}
}
