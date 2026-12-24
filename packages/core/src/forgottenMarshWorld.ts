import {FL_LIFESTEAL_MAX_STAT} from './forgottenCombatRules';
/** Four-region envelope, with canonical quest proof and legacy v2 migration. */
import {serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';
import {flPetValid} from './forgottenPetEquipment';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenForWorld,flReadGreenWorldSaveForWorld,flRestoreGreenStateForWorld,type FlGreenSnapshot} from './forgottenWorldSave';
import {flWorldHeroPreserved,flWorldGreenPreserved,type FlWorldV2,type FlTravellingHero,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import {flReadCrystalWorld,type FlCrystalSaveAdapter,type FlCrystalCapture} from './forgottenCrystalWorld';
export interface FlMarshSaveAdapter<M extends object>{
 readonly ready:boolean;
 create():M;
 read(value:unknown):M|null;
 leaveStatus(local:M):'ready'|'raid'|'bastion';
 preservesProgress(previous:M,next:M):boolean;
 /** Canonical final Necromancer *keeper claim*, never a kill alone or hero slot field. */
 necromancerClaimed(local:M):boolean;
}
export type FlMarshRegion='green'|'deadforest'|'crystal'|'marsh';
export type FlMarshWorld<D extends object,C extends object,M extends object>=Omit<FlWorldV2<D>,'activeRegion'|'regions'>&{activeRegion:FlMarshRegion;regions:{green:FlGreenSnapshot;deadforest?:D;crystal?:C;marsh?:M}};
export type FlMarshCapture<D extends object,C extends object,M extends object>=FlCrystalCapture<D,C>|{region:'marsh';local:M;hero:FlTravellingHero};
export type FlMarshFailure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion'|'route';
type Result<D extends object,C extends object,M extends object>={ok:true;world:FlMarshWorld<D,C,M>}|{ok:false;reason:FlMarshFailure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const localOnly=(v:unknown):v is Record<string,unknown>=>record(v)&&![...heroKeys,'v','activeRegion','revision','regions'].some(k=>Object.hasOwn(v,k));
const revision=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<Number.MAX_SAFE_INTEGER;
const greenPolicy=(green:FlGreenSnapshot,titan:boolean,curse=false):FlHeroMilestones=>({unlockedSlots:titan?3:green.kills.king?2:1,lifestealUnlocked:curse});
function greenEnvelope(hero:FlTravellingHero,local:FlGreenSnapshot,titan:boolean,curse=false){
 const {pet,...shared}=hero;
 return flReadGreenWorldSaveForWorld(JSON.stringify({v:2,activeRegion:'green',hero:shared,regions:{green:local}}),greenPolicy(local,titan,curse));
}
export function flReadMarshWorld<D extends object,C extends object,M extends object>(raw:string|null,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>):FlMarshWorld<D,C,M>|null{
 if(!raw||raw.length>640000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  // Existing three-region, two-region and old Green v2 use the exact deployed reader/migration.
  if(!record(w)||!record(w.regions)||!Object.hasOwn(w.regions,'marsh'))return flReadCrystalWorld(raw,df,crystal);
  if(!df.ready||!crystal.ready||!marsh.ready||!exact(w,['v','revision','activeRegion','hero','regions'])||w.v!==2||!revision(w.revision)||
   (w.activeRegion!=='green'&&w.activeRegion!=='deadforest'&&w.activeRegion!=='crystal'&&w.activeRegion!=='marsh')||!record(w.hero)||!flWorldHeroKeysValid(w.hero,heroKeys)||!exact(w.regions,['green','deadforest','crystal','marsh'])||
   !localOnly(w.regions.green)||!localOnly(w.regions.deadforest)||!localOnly(w.regions.crystal)||!localOnly(w.regions.marsh))return null;
  const forest=df.read(w.regions.deadforest),mine=crystal.read(w.regions.crystal),swamp=marsh.read(w.regions.marsh);
  if(!forest||!mine||!swamp||!localOnly(swamp)||!crystal.titanClaimed(mine)||!localOnly(forest)||!localOnly(mine)||df.entClaimed?.(forest)!==true||!flPetValid(w.hero.pet,true))return null;
  const g=greenEnvelope(w.hero as FlTravellingHero,w.regions.green as FlGreenSnapshot,true,marsh.necromancerClaimed(swamp));
  if(!g||marsh.necromancerClaimed(swamp)&&(g.hero.stats.lifesteal<1||g.hero.stats.lifesteal>FL_LIFESTEAL_MAX_STAT)||!g.regions.green.completed||g.regions.green.quest!==6||g.regions.green.defense!==3||g.regions.green.kills.king<1)return null;
  return {v:2,revision:w.revision,activeRegion:w.activeRegion as FlMarshRegion,hero:{...g.hero,pet:w.hero.pet},regions:{green:g.regions.green,deadforest:forest,crystal:mine,marsh:swamp}};
 }catch{return null;}
}
export function flRestoreMarshWorldGreen<D extends object,C extends object,M extends object>(world:NoInfer<FlMarshWorld<D,C,M>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>):FlState|null{
 const w=flReadMarshWorld(JSON.stringify(world),df,crystal,marsh);if(!w)return null;
 const titan=!!w.regions.crystal&&crystal.titanClaimed(w.regions.crystal),curse=!!w.regions.marsh&&marsh.necromancerClaimed(w.regions.marsh),g=greenEnvelope(w.hero,w.regions.green,titan,curse);
 return g?flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,titan,curse)):null;
}
export function flPrepareMarshWorldCandidate<D extends object,C extends object,M extends object>(world:NoInfer<FlMarshWorld<D,C,M>>,expectedRevision:number,capture:NoInfer<FlMarshCapture<D,C,M>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,destination?:FlMarshRegion):Result<D,C,M>{
 const invalid={ok:false,reason:'invalid'} as const;
 try{
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&!['green','deadforest','crystal','marsh'].includes(destination))return invalid;
  if(destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&Math.abs(['green','deadforest','crystal','marsh'].indexOf(world.activeRegion)-['green','deadforest','crystal','marsh'].indexOf(destination))!==1)return {ok:false,reason:'route'};
  if(destination==='deadforest'&&!df.ready||destination==='crystal'&&!crystal.ready||destination==='marsh'&&!marsh.ready)return {ok:false,reason:'locked'};
  const base=flReadMarshWorld(JSON.stringify(world),df,crystal,marsh);if(!base||!revision(base.revision+1))return invalid;
  const cap=JSON.parse(JSON.stringify(capture)) as FlMarshCapture<D,C,M>,regions={...base.regions};
  let hero:FlTravellingHero,green:FlGreenSnapshot;
  if(cap.region==='green'){
   // Green may kill its own King in this capture; later slots derive only from canonical Titan.
   const current=flMigrateGreenForWorld(serializeForgottenLands(cap.state),greenPolicy({...regions.green,kills:cap.state.kills},!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh)));
   if(!current||!flWorldGreenPreserved(base.regions.green,current.regions.green))return invalid;
   hero={...current.hero,pet:cap.pet===undefined?base.hero.pet:cap.pet};
   green=current.regions.green;
  }else{
   if(!record(cap.hero)||!flWorldHeroKeysValid(cap.hero,heroKeys)||!localOnly(cap.local))return invalid;
   if(cap.region==='deadforest'){
    const local=df.read(cap.local);if(!local||!localOnly(local)||!regions.deadforest||!df.preservesProgress(regions.deadforest,local))return invalid;
    regions.deadforest=local;
   }else if(cap.region==='crystal'){
    const local=crystal.read(cap.local);if(!crystal.ready||!local||!localOnly(local)||!regions.crystal||!crystal.preservesProgress(regions.crystal,local))return invalid;
    regions.crystal=local;
   }else{
    const local=marsh.read(cap.local);if(!marsh.ready||!local||!localOnly(local)||!regions.marsh||!marsh.preservesProgress(regions.marsh,local))return invalid;
    regions.marsh=local;
   }
   const g=greenEnvelope(cap.hero,regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh));
   if(!g)return invalid;hero={...g.hero,pet:cap.hero.pet};green=g.regions.green;
  }
  if(!flWorldHeroPreserved(base.hero,hero)||!flPetValid(hero.pet,!!regions.deadforest&&df.entClaimed?.(regions.deadforest)===true))return invalid;
  regions.green=green;
  if(destination!==undefined){
   if(cap.region==='green'){
    const g=greenEnvelope(hero,green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh));if(!g)return invalid;
    const restored=flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh)));if(!restored)return invalid;
    const status=flCanLeaveGreen(restored);if(status!=='ready')return {ok:false,reason:status};
    if(!regions.deadforest){const created=df.create();if(!localOnly(created))return invalid;const local=df.read(created);if(!local||!localOnly(local)||df.entClaimed?.(local)===true)return invalid;regions.deadforest=local;}
   }else if(cap.region==='deadforest'){
    const local=regions.deadforest!;const status=df.leaveStatus(local);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='crystal'){
     if(df.entClaimed?.(local)!==true)return {ok:false,reason:'unfinished'};
     if(!regions.crystal){const created=crystal.create();if(!localOnly(created))return invalid;const mine=crystal.read(created);if(!mine||!localOnly(mine)||crystal.titanClaimed(mine))return invalid;regions.crystal=mine;}
    }
   }else if(cap.region==='crystal'){
    const status=crystal.leaveStatus(regions.crystal!);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='marsh'){
     if(!crystal.titanClaimed(regions.crystal!))return {ok:false,reason:'unfinished'};
     if(!regions.marsh){const created=marsh.create();if(!localOnly(created))return invalid;const swamp=marsh.read(created);if(!swamp||!localOnly(swamp)||marsh.necromancerClaimed(swamp))return invalid;regions.marsh=swamp;}
    }
   }else{const status=marsh.leaveStatus(regions.marsh!);if(status!=='ready')return {ok:false,reason:status};}
  }
  const candidate={v:2,revision:base.revision+1,activeRegion:destination??base.activeRegion,hero,regions};
  const verified=flReadMarshWorld(JSON.stringify(candidate),df,crystal,marsh);
  return verified?{ok:true,world:verified}:invalid;
 }catch{return invalid;}
}
