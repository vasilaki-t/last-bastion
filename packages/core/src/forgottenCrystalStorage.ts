/** Inactive Crystal-capable storage boundary. Runtime imports remain two-region.
 * A future caller must hold the same Web Lock as Green/Forest; these functions
 * reuse the deployed storage fence, never write v1 keys, and never fall back to
 * stale v1 after any v2 bytes exist. */
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import {flReadCrystalWorld,flPrepareCrystalWorldCandidate,type FlCrystalWorld,type FlCrystalCapture,type FlCrystalRegion,type FlCrystalSaveAdapter,type FlCrystalFailure} from './forgottenCrystalWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';
function codec<D extends object,C extends object>(df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>):FlStorageCodec<FlCrystalWorld<D,C>,FlCrystalCapture<D,C>,FlCrystalRegion,FlCrystalFailure>{
 return {read:raw=>flReadCrystalWorld(raw,df,crystal),migrate:raw=>flMigrateWorld<D>(raw),expanding:(previous,next)=>!previous.regions.crystal&&!!next.regions.crystal,prepare:(w,r,c,d)=>flPrepareCrystalWorldCandidate(w,r,c,df,crystal,d)};
}
export function flOpenCrystalStorage<D extends object,C extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>){
 return flOpenStorageUsing(storage,codec(df,crystal));
}
export function flCommitCrystalStorage<D extends object,C extends object>(storage:FlStorage,session:FlStorageSession<FlCrystalWorld<D,C>>,expectedRevision:number,capture:FlCrystalCapture<D,C>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,destination?:FlCrystalRegion){
 return flCommitStorageUsing(storage,session,expectedRevision,capture,codec(df,crystal),destination);
}
/** Same lease rule as current Green travel: retain the exact v2 session;
 * only initial v1 migration may open a lease against exact just-saved bytes.
 * Never adopt another tab's newer revision after a successful Green save. */
export function flCrystalGreenTravelSession<D extends object,C extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,session:FlStorageSession<FlCrystalWorld<D,C>>|null,legacySaved:string|null):FlStorageSession<FlCrystalWorld<D,C>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenCrystalStorage(storage,df,crystal);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
