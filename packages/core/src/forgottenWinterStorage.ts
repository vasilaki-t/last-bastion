/** Inactive Winter-capable storage. Reuses the exact deployed key/lease/fence implementation. */
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import type {FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import type {FlMarshSaveAdapter} from './forgottenMarshWorld';
import {flReadWinterWorld,flPrepareWinterWorldCandidate,type FlWinterWorld,type FlWinterCapture,type FlWinterRegion,type FlWinterSaveAdapter,type FlWinterFailure} from './forgottenWinterWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';
function codec<D extends object,C extends object,M extends object,W extends object>(df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>):FlStorageCodec<FlWinterWorld<D,C,M,W>,FlWinterCapture<D,C,M,W>,FlWinterRegion,FlWinterFailure>{
 return {read:raw=>flReadWinterWorld(raw,df,crystal,marsh,winter),migrate:raw=>flMigrateWorld<D>(raw),expanding:(previous,next)=>(!previous.regions.crystal&&!!next.regions.crystal)||(!previous.regions.marsh&&!!next.regions.marsh)||(!previous.regions.winter&&!!next.regions.winter),prepare:(w,r,c,d)=>flPrepareWinterWorldCandidate(w,r,c,df,crystal,marsh,winter,d)};
}
export function flOpenWinterStorage<D extends object,C extends object,M extends object,W extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>){
 return flOpenStorageUsing(storage,codec(df,crystal,marsh,winter));
}
export function flCommitWinterStorage<D extends object,C extends object,M extends object,W extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlWinterWorld<D,C,M,W>>>,expectedRevision:number,capture:NoInfer<FlWinterCapture<D,C,M,W>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,destination?:FlWinterRegion){
 return flCommitStorageUsing(storage,session,expectedRevision,capture,codec(df,crystal,marsh,winter),destination);
}
export function flWinterGreenTravelSession<D extends object,C extends object,M extends object,W extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,session:NoInfer<FlStorageSession<FlWinterWorld<D,C,M,W>>>|null,legacySaved:string|null):FlStorageSession<FlWinterWorld<D,C,M,W>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenWinterStorage(storage,df,crystal,marsh,winter);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
