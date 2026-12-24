/** Local, explicit and empty-storage-only Forgotten Lands portability. No cloud/profile/album writes. */
import {FORGOTTEN_SAVE_KEY,readForgottenLands,serializeForgottenLands,flLevel} from './forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from './forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY,type FlStorage} from './forgottenWorldStorage';
import {flOpenRebirthStorage,flReadRebirthWorld,flRebirthActive,flRebirthCycle} from './forgottenRebirthWorld';
import {FL_DF_COMBAT_ADAPTER} from './forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from './forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from './forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from './forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from './forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from './forgottenChaosLandsCombat';

const adapters=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
/** Must equal the existing native Forgotten Lands writer lease. */
export const FL_PORTABLE_LOCK_NAME='lb-forgotten-world-exclusive';
export const FL_PORTABLE_FORMAT='last-bastion-forgotten-world';
export const FL_PORTABLE_MAX_BYTES=6_000_000;
export const FL_PORTABLE_KEYS=[FORGOTTEN_SAVE_KEY,FL_LEGACY_BACKUP_KEY,FORGOTTEN_WORLD_SAVE_KEY,FL_WORLD_BACKUP_KEY] as const;
type Source='v1-primary'|'v1-backup'|'v2-primary'|'v2-backup';
type Version=1|2|3|4;
export type FlPortableStorage=FlStorage&{removeItem(key:string):void};
type Summary={version:Version;region:string;cycle:string;level:number;xp:number;unlockedSlots:number;equipped:number;gold:number;ore:number;wood:number;crystals:number;souls:number;shards:number};
export type FlPortablePreview={summary:Summary;fileExportedAt:number|null;fileSource:Source|null};
type Candidate={canonicalRaw:string;preview:FlPortablePreview};
type Invalid={ok:false;reason:'invalid'|'tooLarge'};
type Inspection={ok:true;candidate:Candidate}|Invalid;
type ExportResult={ok:true;raw:string;preview:FlPortablePreview}|{ok:false;reason:'empty'|'invalid'|'unavailable'|'tooLarge'};
export type FlPortableImportResult={ok:true;preview:FlPortablePreview}|{ok:false;reason:'cancelled'|'lockUnavailable'|'busy'|'occupied'|'conflict'|'write'|'verify'|'rollback'|'invalid'|'tooLarge'};
/** UI must pass navigator.locks.request bound to its owner. No fallback to a soft lock. */
export type FlPortableLockRequest=(name:string,options:{mode:'exclusive';ifAvailable:true},callback:(lock:{name:string;mode:string}|null)=>FlPortableImportResult)=>Promise<FlPortableImportResult>;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const ownKeys=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const sourceValid=(v:unknown):v is Source=>v==='v1-primary'||v==='v1-backup'||v==='v2-primary'||v==='v2-backup';
const timestampValid=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=253402300799999;
function withinBytes(raw:string){return raw.length<=FL_PORTABLE_MAX_BYTES&&new TextEncoder().encode(raw).length<=FL_PORTABLE_MAX_BYTES;}
/** Bound untrusted decoded JSON before passing it to any existing reader. */
function safeTree(root:unknown){
 const stack:[unknown,number][]=[[root,0]];let nodes=0;
 while(stack.length){const [v,d]=stack.pop()!;if(++nodes>300000||d>32)return false;
  if(v===null||typeof v==='boolean')continue;
  if(typeof v==='number'){if(!Number.isFinite(v))return false;continue;}
  if(typeof v==='string'){if(v.length>1_350_000)return false;continue;}
  if(Array.isArray(v)){if(v.length>4000)return false;for(const el of v)stack.push([el,d+1]);continue;}
  if(!record(v))return false;
  const keys=Object.keys(v);if(keys.length>3000)return false;
  for(const k of keys){if(k.length>128||k==='__proto__'||k==='constructor'||k==='prototype')return false;stack.push([v[k],d+1]);}
 }
 return true;
}
function canonical(value:unknown):{raw:string;summary:Summary}|null{
 if(!record(value)||!safeTree(value))return null;
 const input=JSON.stringify(value);
 const summary=(hero:{xp:number;unlockedSlots:number;slots:readonly unknown[];gold:number;ore:number;wood:number;crystals:number;souls:number;shards:number},version:Version,region:string,cycle:string):Summary=>({version,region,cycle,level:flLevel(hero),xp:hero.xp,unlockedSlots:hero.unlockedSlots,equipped:hero.slots.filter(Boolean).length,gold:hero.gold,ore:hero.ore,wood:hero.wood,crystals:hero.crystals,souls:hero.souls,shards:hero.shards});
 if(value.v===1){
  const state=readForgottenLands(input);if(!state||!safeTree(state))return null;
  const raw=serializeForgottenLands(state),second=readForgottenLands(raw);
  if(!second||serializeForgottenLands(second)!==raw)return null;
  return {raw,summary:summary(state,1,'green','0')};
 }
 if(value.v!==2&&value.v!==3&&value.v!==4)return null;
 const state=flReadRebirthWorld(input,...adapters);if(!state||!safeTree(state))return null;
 const raw=JSON.stringify(state),second=flReadRebirthWorld(raw,...adapters);
 if(!second||JSON.stringify(second)!==raw)return null;
 const active=flRebirthActive(state);
 return {raw,summary:summary(active.hero,state.v,active.activeRegion,flRebirthCycle(state))};
}
/** File metadata is declared by the file; it never authenticates provenance or save time. */
export function flInspectPortableSave(raw:string):Inspection{
 try{
  if(!withinBytes(raw))return {ok:false,reason:'tooLarge'};
  const root:unknown=JSON.parse(raw);if(!record(root)||!safeTree(root))return {ok:false,reason:'invalid'};
  let value:unknown=root,fileExportedAt:number|null=null,fileSource:Source|null=null;
  if(Object.hasOwn(root,'format')){
   if(!ownKeys(root,['format','version','exportedAt','source','payload'])||root.format!==FL_PORTABLE_FORMAT||root.version!==1||!timestampValid(root.exportedAt)||!sourceValid(root.source))return {ok:false,reason:'invalid'};
   fileExportedAt=root.exportedAt;fileSource=root.source;value=root.payload;
  }
  const c=canonical(value);if(!c||fileSource!==null&&(fileSource.startsWith('v1')!==(c.summary.version===1)))return {ok:false,reason:'invalid'};
  return {ok:true,candidate:{canonicalRaw:c.raw,preview:{summary:c.summary,fileExportedAt,fileSource}}};
 }catch{return {ok:false,reason:'invalid'};}
}
/** Read only: selects the exact same primary or recovered backup as the game opener. */
export function flExportPortableSave(storage:FlStorage,exportedAt=Date.now()):ExportResult{
 try{
  if(!timestampValid(exportedAt))return {ok:false,reason:'invalid'};
  const opened=flOpenRebirthStorage(storage,...adapters);if(!opened.ok)return opened;
  const s=opened.session,selected=s.source==='v1-primary'?s.legacyRaw:s.source==='v1-backup'?s.legacyBackupRaw:s.source==='v2-primary'?s.primaryRaw:s.backupRaw;
  if(selected===null||!withinBytes(selected))return {ok:false,reason:selected===null?'invalid':'tooLarge'};
  const payload=canonical(JSON.parse(selected));if(!payload)return {ok:false,reason:'invalid'};
  const raw=JSON.stringify({format:FL_PORTABLE_FORMAT,version:1,exportedAt,source:s.source,payload:JSON.parse(payload.raw)});
  const checked=flInspectPortableSave(raw);return checked.ok?{ok:true,raw,preview:checked.candidate.preview}:checked;
 }catch{return {ok:false,reason:'unavailable'};}
}
function empty(s:FlStorage){return FL_PORTABLE_KEYS.every(k=>s.getItem(k)===null);}
function restoreUnderLock(storage:FlPortableStorage,c:Candidate):FlPortableImportResult{
 const legacy=c.preview.summary.version===1,primary=legacy?FORGOTTEN_SAVE_KEY:FORGOTTEN_WORLD_SAVE_KEY,backup=legacy?FL_LEGACY_BACKUP_KEY:FL_WORLD_BACKUP_KEY,raw=c.canonicalRaw;
 const written:typeof FL_PORTABLE_KEYS[number][]=[];
 const expected=()=>FL_PORTABLE_KEYS.every(k=>storage.getItem(k)===(written.includes(k)?raw:null));
 const rollback=(reason:'write'|'verify'|'conflict'):FlPortableImportResult=>{
  let failed=false;
  // Remove only bytes we successfully set and which are still exact. Never touch other keys or restore stale data.
  for(const k of [...written].reverse())try{if(storage.getItem(k)===raw){storage.removeItem(k);if(storage.getItem(k)===raw)failed=true;}}catch{failed=true;}
  return {ok:false,reason:failed?'rollback':reason};
 };
 try{
  if(!empty(storage))return {ok:false,reason:'occupied'};
  // Backup first gives a valid recoverable source if the process is interrupted between writes.
  for(const k of [backup,primary] as const){
   if(!expected())return rollback('conflict');
   try{storage.setItem(k,raw);written.push(k);}catch{return rollback('write');}
   if(!expected())return rollback('verify');
  }
  const opened=flOpenRebirthStorage(storage,...adapters);
  if(!opened.ok||opened.session.source!==(legacy?'v1-primary':'v2-primary')||!(legacy?opened.session.legacyRaw===raw&&opened.session.legacyBackupRaw===raw:opened.session.primaryRaw===raw&&opened.session.backupRaw===raw))return rollback('verify');
  if(!expected())return rollback('conflict');
  return {ok:true,preview:c.preview};
 }catch{return rollback('write');}
}
/** Revalidate confirmed immutable file text, then hold the actual writer lock for all four-key checks/writes.
 * localStorage is not a CAS: callers must use the same native lock as every participating game writer.
 * A non-cooperating external writer is fenced by observable exact-byte checks, not silently overwritten. */
export async function flImportPortableSave(storage:FlPortableStorage,request:FlPortableLockRequest|undefined,raw:string,confirm:boolean):Promise<FlPortableImportResult>{
 if(confirm!==true)return {ok:false,reason:'cancelled'};
 if(!request)return {ok:false,reason:'lockUnavailable'};
 const parsed=flInspectPortableSave(raw);if(!parsed.ok)return parsed;
 try{return await request(FL_PORTABLE_LOCK_NAME,{mode:'exclusive',ifAvailable:true},lock=>{
  if(!lock)return {ok:false,reason:'busy'};
  if(lock.name!==FL_PORTABLE_LOCK_NAME||lock.mode!=='exclusive')return {ok:false,reason:'lockUnavailable'};
  return restoreUnderLock(storage,parsed.candidate);
 });}catch{return {ok:false,reason:'lockUnavailable'};}
}
