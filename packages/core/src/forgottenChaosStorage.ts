/** Inactive Chaos v3-capable storage. Reuses the exact deployed key/lease/fence implementation. */
import {flMigrateWorld,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import type {FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import type {FlMarshSaveAdapter} from './forgottenMarshWorld';
import type {FlWinterSaveAdapter} from './forgottenWinterWorld';
import type {FlFireSaveAdapter} from './forgottenFireWorld';
import {flReadChaosWorld,flPrepareChaosWorldCandidate,type FlChaosWorld,type FlChaosCapture,type FlChaosRegion,type FlChaosSaveAdapter,type FlChaosFailure} from './forgottenChaosWorld';
import {flOpenStorageUsing,flCommitStorageUsing,type FlStorage,type FlStorageCodec,type FlStorageSession} from './forgottenWorldStorage';
function codec<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>):FlStorageCodec<FlChaosWorld<D,C,M,W,F,K>,FlChaosCapture<D,C,M,W,F,K>,FlChaosRegion,FlChaosFailure>{
 return {read:raw=>flReadChaosWorld(raw,df,crystal,marsh,winter,fire,chaos),migrate:raw=>flMigrateWorld<D>(raw),expanding:(previous,next)=>(!previous.regions.crystal&&!!next.regions.crystal)||(!previous.regions.marsh&&!!next.regions.marsh)||(!previous.regions.winter&&!!next.regions.winter)||(!previous.regions.fire&&!!next.regions.fire)||(!previous.regions.chaos&&!!next.regions.chaos),prepare:(w,r,c,d)=>flPrepareChaosWorldCandidate(w,r,c,df,crystal,marsh,winter,fire,chaos,d)};
}
export function flOpenChaosStorage<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>){
 return flOpenStorageUsing(storage,codec(df,crystal,marsh,winter,fire,chaos));
}
export function flCommitChaosStorage<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,session:NoInfer<FlStorageSession<FlChaosWorld<D,C,M,W,F,K>>>,expectedRevision:number,capture:NoInfer<FlChaosCapture<D,C,M,W,F,K>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>,destination?:FlChaosRegion){
 return flCommitStorageUsing(storage,session,expectedRevision,capture,codec(df,crystal,marsh,winter,fire,chaos),destination);
}
export function flChaosGreenTravelSession<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(storage:FlStorage,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>,session:NoInfer<FlStorageSession<FlChaosWorld<D,C,M,W,F,K>>>|null,legacySaved:string|null):FlStorageSession<FlChaosWorld<D,C,M,W,F,K>>|null{
 if(session&&(session.source==='v2-primary'||session.source==='v2-backup'))return session;
 if(legacySaved===null)return null;
 const opened=flOpenChaosStorage(storage,df,crystal,marsh,winter,fire,chaos);
 return opened.ok&&opened.session.source==='v1-primary'&&opened.session.legacyRaw===legacySaved?opened.session:null;
}
