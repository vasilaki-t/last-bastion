/** Inactive Fire-capable storage. Reuses the exact deployed key/lease/fence implementation. */
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import type {FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import type {FlMarshSaveAdapter} from './forgottenMarshWorld';
import type {FlWinterSaveAdapter} from './forgottenWinterWorld';
import {flReadFireWorld,flPrepareFireWorldCandidate,type FlFireWorld,type FlFireCapture,type FlFireRegion,type FlFireSaveAdapter,type FlFireFailure} from './forgottenFireWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';
function codec<D extends object,C extends object,M extends object,W extends object,F extends object>(df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>):FlStorageCodec<FlFireWorld<D,C,M,W,F>,FlFireCapture<D,C,M,W,F>,FlFireRegion,FlFireFailure>{
 return {read:raw=>flReadFireWorld(raw,df,crystal,marsh,winter,fire),migrate:raw=>flMigrateWorld<D>(raw),expanding:(previous,next)=>(!previous.regions.crystal&&!!next.regions.crystal)||(!previous.regions.marsh&&!!next.regions.marsh)||(!previous.regions.winter&&!!next.regions.winter)||(!previous.regions.fire&&!!next.regions.fire),prepare:(w,r,c,d)=>flPrepareFireWorldCandidate(w,r,c,df,crystal,marsh,winter,fire,d)};
}
export function flOpenFireStorage<D extends object,C extends object,M extends object,W extends object,F extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>){
 return flOpenStorageUsing(storage,codec(df,crystal,marsh,winter,fire));
}
export function flCommitFireStorage<D extends object,C extends object,M extends object,W extends object,F extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlFireWorld<D,C,M,W,F>>>,expectedRevision:number,capture:NoInfer<FlFireCapture<D,C,M,W,F>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,destination?:FlFireRegion){
 return flCommitStorageUsing(storage,session,expectedRevision,capture,codec(df,crystal,marsh,winter,fire),destination);
}
export function flFireGreenTravelSession<D extends object,C extends object,M extends object,W extends object,F extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,session:NoInfer<FlStorageSession<FlFireWorld<D,C,M,W,F>>>|null,legacySaved:string|null):FlStorageSession<FlFireWorld<D,C,M,W,F>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenFireStorage(storage,df,crystal,marsh,winter,fire);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
