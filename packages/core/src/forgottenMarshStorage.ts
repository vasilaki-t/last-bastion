/** Marsh-capable storage. Reuses the exact deployed key/lease/fence implementation. */
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import type {FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import {flReadMarshWorld,flPrepareMarshWorldCandidate,type FlMarshWorld,type FlMarshCapture,type FlMarshRegion,type FlMarshSaveAdapter,type FlMarshFailure} from './forgottenMarshWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';
function codec<D extends object,C extends object,M extends object>(df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>):FlStorageCodec<FlMarshWorld<D,C,M>,FlMarshCapture<D,C,M>,FlMarshRegion,FlMarshFailure>{
 return {read:raw=>flReadMarshWorld(raw,df,crystal,marsh),migrate:raw=>flMigrateWorld<D>(raw),expanding:(previous,next)=>(!previous.regions.crystal&&!!next.regions.crystal)||(!previous.regions.marsh&&!!next.regions.marsh),prepare:(w,r,c,d)=>flPrepareMarshWorldCandidate(w,r,c,df,crystal,marsh,d)};
}
export function flOpenMarshStorage<D extends object,C extends object,M extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>){
 return flOpenStorageUsing(storage,codec(df,crystal,marsh));
}
export function flCommitMarshStorage<D extends object,C extends object,M extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlMarshWorld<D,C,M>>>,expectedRevision:number,capture:NoInfer<FlMarshCapture<D,C,M>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,destination?:FlMarshRegion){
 return flCommitStorageUsing(storage,session,expectedRevision,capture,codec(df,crystal,marsh),destination);
}
export function flMarshGreenTravelSession<D extends object,C extends object,M extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,session:NoInfer<FlStorageSession<FlMarshWorld<D,C,M>>>|null,legacySaved:string|null):FlStorageSession<FlMarshWorld<D,C,M>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenMarshStorage(storage,df,crystal,marsh);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
