// Keep scoped records isolated from cached clients which only understand historical mode keys.
import {cloudRef,store} from './save';
import {RECORDS_KEY as KEY,SCOPED_RECORDS_KEY as SCOPED,recKey,betterRecord as better,readPersonalRecords,mergePersonalRecords as merge,legacyPersonalRecords as legacy,scopedPersonalRecords as scoped,type PersonalRecords,type Rec,type RecordParty} from './recordData';
export type {Rec} from './recordData';
export {recKey} from './recordData';
function current():PersonalRecords{return merge(readPersonalRecords(store().getItem(KEY)),scoped(readPersonalRecords(store().getItem(SCOPED))));}
let recs=current();
function persistScoped(){
 // Re-read before writing so a stale sequential tab does not overwrite a different party's record.
 recs=merge(recs,current());
 const next=scoped(recs),stored=scoped(readPersonalRecords(store().getItem(SCOPED)));
 if(Object.keys(next).some(k=>better(stored[k],next[k])))try{store().setItem(SCOPED,JSON.stringify(next));}catch{/* storage unavailable */}
}
function persistLegacy(){
 recs=merge(recs,current());const old=readPersonalRecords(store().getItem(KEY));
 const next=merge(old,legacy(recs));
 if(Object.keys(next).some(k=>better(old[k],next[k])))try{store().setItem(KEY,JSON.stringify(next));}catch{/* storage unavailable */}
}
// Copy any v197 scoped results to the protected key immediately; original v1 bytes untouched.
persistScoped();
export function reloadLocalRecords(){recs=merge(recs,current());persistScoped();}
export function getRecord(hero:string,diff:string,endless:boolean,party:RecordParty=0):Rec|undefined{reloadLocalRecords();return recs[recKey(hero,diff,endless,party)];}
export function submitRecord(hero:string,diff:string,endless:boolean,r:Rec,party:RecordParty=0):{prev?:Rec;isNew:boolean}{
 reloadLocalRecords();const k=recKey(hero,diff,endless,party),prev=recs[k],isNew=better(prev,r);
 if(isNew){recs={...recs,[k]:r};if(party===0)persistLegacy();else persistScoped();void syncRecords();}
 return {prev,isNew};
}
/** Best per key; scoped cloud document cannot be erased by older clients writing records. */
export async function syncRecords():Promise<boolean>{
 try{
  const oldDoc=await cloudRef('records'),scopedDoc=await cloudRef('records_scoped_v2');
  if(!oldDoc&&!scopedDoc)return false;
  const read=async(d:NonNullable<typeof oldDoc>)=>{const snap=await d.get(),raw=snap.exists?snap.data().json:null;return typeof raw==='string'?readPersonalRecords(raw):{};};
  const oldRemote=oldDoc?await read(oldDoc):{},scopedRemote=scopedDoc?scoped(await read(scopedDoc)):{};
  reloadLocalRecords();const before=recs;recs=merge(merge(recs,oldRemote),scopedRemote);
  const changed=Object.keys(recs).some(k=>better(before[k],recs[k]));
  persistScoped();persistLegacy();
  const scopedResult=scoped(recs),legacyResult=merge(oldRemote,legacy(recs));
  if(scopedDoc&&Object.keys(scopedResult).some(k=>better(scopedRemote[k],scopedResult[k])))await scopedDoc.set({json:JSON.stringify(scopedResult)});
  if(oldDoc&&Object.keys(legacyResult).some(k=>better(oldRemote[k],legacyResult[k])))await oldDoc.set({json:JSON.stringify(legacyResult)});
  return changed;
 }catch{return false;}
}
