import {FORGOTTEN_SAVE_KEY} from './forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from './forgottenWorldSave';
import {flMigrateWorld,flReadWorld,flPrepareWorldCandidate,type FlActiveCapture,type FlDeadForestSaveAdapter,type FlPlayableRegion,type FlWorldCandidate,type FlWorldV2} from './forgottenWorldTransition';

/** Narrow storage boundary; no DOM or user storage is touched unless caller explicitly passes storage. */
export type FlStorage={getItem(key:string):string|null;setItem(key:string,value:string):void};
export const FL_WORLD_BACKUP_KEY=FORGOTTEN_WORLD_SAVE_KEY+'_backup';
export const FL_LEGACY_BACKUP_KEY=FORGOTTEN_SAVE_KEY+'_backup';
type Source='v2-primary'|'v2-backup'|'v1-primary'|'v1-backup';
export type FlWorldStorageSession<D extends object>={
 world:FlWorldV2<D>;source:Source;primaryRaw:string|null;backupRaw:string|null;
 legacyRaw:string|null;legacyBackupRaw:string|null;
};
export type FlWorldStorageOpen<D extends object>=
 {ok:true;session:FlWorldStorageSession<D>}|{ok:false;reason:'empty'|'invalid'|'unavailable'};
type CandidateFailure=Extract<FlWorldCandidate<object>,{ok:false}>['reason'];
export type FlWorldStorageCommit<D extends object>=
 {ok:true;session:FlWorldStorageSession<D>;backupWarning:boolean}|
 {ok:false;reason:'conflict'|'write'|'verify'|'candidate';candidateReason?:CandidateFailure;retrySession?:FlWorldStorageSession<D>};

/**
 * Read v2 before v1. Never silently resurrect stale v1 after any v2 data exists.
 * If current v2 is corrupt, only a validated v2 backup can recover.
 * Migrating v1 is purely in memory: no creation, deletion or rewrite of storage.
 */
export function flOpenWorldStorage<D extends object>(storage:FlStorage,adapter:FlDeadForestSaveAdapter<D>):FlWorldStorageOpen<D>{
 try{
  const primaryRaw=storage.getItem(FORGOTTEN_WORLD_SAVE_KEY),backupRaw=storage.getItem(FL_WORLD_BACKUP_KEY);
  const base={primaryRaw,backupRaw,legacyRaw:null,legacyBackupRaw:null};
  if(primaryRaw!==null||backupRaw!==null){
   const main=flReadWorld(primaryRaw,adapter);if(main)return {ok:true,session:{...base,world:main,source:'v2-primary'}};
   const backup=flReadWorld(backupRaw,adapter);
   return backup?{ok:true,session:{...base,world:backup,source:'v2-backup'}}:{ok:false,reason:'invalid'};
  }
  const legacyRaw=storage.getItem(FORGOTTEN_SAVE_KEY),legacyBackupRaw=storage.getItem(FL_LEGACY_BACKUP_KEY);
  if(legacyRaw===null&&legacyBackupRaw===null)return {ok:false,reason:'empty'};
  const main=flMigrateWorld<D>(legacyRaw);if(main)return {ok:true,session:{...base,legacyRaw,legacyBackupRaw,world:main,source:'v1-primary'}};
  const backup=flMigrateWorld<D>(legacyBackupRaw);
  return backup?{ok:true,session:{...base,legacyRaw,legacyBackupRaw,world:backup,source:'v1-backup'}}:{ok:false,reason:'invalid'};
 }catch{return {ok:false,reason:'unavailable'};}
}
const legacy=(s:FlWorldStorageSession<object>)=>s.source==='v1-primary'||s.source==='v1-backup';
/** Reuse the exact lease from the immediately preceding Green save. For v1,
 * compare the just-written primary bytes before adopting the migration lease.
 * Never rebase unsaved gameplay on a newly opened v2 revision. The commit
 * below still fences both keys again in case they changed after this call. */
export function flWorldGreenTravelSession<D extends object>(storage:FlStorage,adapter:FlDeadForestSaveAdapter<D>,session:FlWorldStorageSession<D>|null,legacySaved:string|null):FlWorldStorageSession<D>|null{
 if(session&&!legacy(session))return session;
 if(legacySaved===null)return null;
 const opened=flOpenWorldStorage(storage,adapter);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}


function unchanged<D extends object>(storage:FlStorage,session:FlWorldStorageSession<D>,backupRaw=session.backupRaw){
 return storage.getItem(FORGOTTEN_WORLD_SAVE_KEY)===session.primaryRaw&&storage.getItem(FL_WORLD_BACKUP_KEY)===backupRaw&&
  (!legacy(session)||storage.getItem(FORGOTTEN_SAVE_KEY)===session.legacyRaw&&storage.getItem(FL_LEGACY_BACKUP_KEY)===session.legacyBackupRaw);
}

/**
 * Capture and prepare one candidate, then commit exact bytes.
 * Requires exclusive caller serialization (Web Locks where supported) for strict cross-tab
 * concurrency. The read/compare/recheck fence below rejects stale sequential sessions and
 * detects observable concurrent changes, but localStorage alone is not an atomic CAS.
 * No storage writes occur for rejected candidates. Existing v1 and v1 backup are never written.
 * Caller swaps the active renderer/state ONLY on ok:true.
 */
export function flCommitWorldStorage<D extends object>(storage:FlStorage,session:FlWorldStorageSession<D>,expectedRevision:number,capture:FlActiveCapture<D>,adapter:FlDeadForestSaveAdapter<D>,destination?:FlPlayableRegion):FlWorldStorageCommit<D>{
 const isMigration=legacy(session);
 // No v2 writes before first successful entry from a legacy save. In particular, a
 // locked/unfinished attempt or ordinary Green save keeps the existing v1 runtime.
 if(isMigration&&destination!=='deadforest')return {ok:false,reason:'candidate',candidateReason:'locked'};
 let backupRaw=session.backupRaw;
 try{
  if(!unchanged(storage,session))return {ok:false,reason:'conflict'};
  // Re-read canonical baseline from the fenced bytes; never trust a caller's mutable
  // session.world object (game logic may hold its own travelling hero by reference).
  const opened=flOpenWorldStorage(storage,adapter);
  if(!opened.ok||opened.session.source!==session.source||opened.session.primaryRaw!==session.primaryRaw||opened.session.backupRaw!==session.backupRaw||opened.session.legacyRaw!==session.legacyRaw||opened.session.legacyBackupRaw!==session.legacyBackupRaw)return {ok:false,reason:'conflict'};
  const candidate=flPrepareWorldCandidate(opened.session.world,expectedRevision,capture,adapter,destination);
  if(!candidate.ok)return {ok:false,reason:'candidate',candidateReason:candidate.reason};
  const primaryRaw=JSON.stringify(candidate.world);
  if(!flReadWorld(primaryRaw,adapter))return {ok:false,reason:'candidate',candidateReason:'invalid'};
  if(!unchanged(storage,session))return {ok:false,reason:'conflict'};
  // For an existing valid v2 primary, preserve old bytes before replacing it.
  // Never overwrite a known valid backup with corrupt recovered primary bytes.
  // The first migration skips backup until after primary write/readback: if the
  // first setItem fails atomically (quota/denial), both v2 keys remain absent.
  if(session.source==='v2-primary'&&session.primaryRaw!==null&&backupRaw!==session.primaryRaw){
   try{storage.setItem(FL_WORLD_BACKUP_KEY,session.primaryRaw);}catch{return {ok:false,reason:'write'};}
   backupRaw=session.primaryRaw;
   if(!unchanged(storage,session,backupRaw))return {ok:false,reason:'conflict'};
  }
  if(!unchanged(storage,session,backupRaw))return {ok:false,reason:'conflict'};
  try{storage.setItem(FORGOTTEN_WORLD_SAVE_KEY,primaryRaw);}catch{
   // Only our successful backup refresh changed bytes. Keep the exact old
   // canonical primary/revision; never adopt a new writer's state or candidate.
   // Returning the fenced lease allows a retry without losing in-memory progress.
   if(backupRaw!==session.backupRaw&&unchanged(storage,session,backupRaw))return {ok:false,reason:'write',retrySession:{...opened.session,backupRaw}};
   return {ok:false,reason:'write'};
  }
  const verify=storage.getItem(FORGOTTEN_WORLD_SAVE_KEY);
  if(verify!==primaryRaw||!flReadWorld(verify,adapter))return {ok:false,reason:'verify'};
  // First committed v2 state has no older v2 primary. Store a duplicate verified
  // copy as optional recovery. Failure here does not undo the successful primary.
  let backupWarning=false;
  if(isMigration){
   if(storage.getItem(FL_WORLD_BACKUP_KEY)!==backupRaw)return {ok:false,reason:'conflict'};
   try{storage.setItem(FL_WORLD_BACKUP_KEY,primaryRaw);}
   catch{backupWarning=true;}
   backupRaw=storage.getItem(FL_WORLD_BACKUP_KEY);
   if(backupRaw!==primaryRaw)backupWarning=true;
  }
  // Even after successful write, a later competing overwrite is never reported
  // as success. Do not roll back external bytes or restore stale v1.
  if(storage.getItem(FORGOTTEN_WORLD_SAVE_KEY)!==primaryRaw||storage.getItem(FL_WORLD_BACKUP_KEY)!==backupRaw)return {ok:false,reason:'conflict'};
  return {ok:true,backupWarning,session:{world:candidate.world,source:'v2-primary',primaryRaw,backupRaw,legacyRaw:null,legacyBackupRaw:null}};
 }catch{return {ok:false,reason:'write'};}
}
