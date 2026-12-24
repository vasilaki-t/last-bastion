/** Inactive third-region envelope. No runtime storage/UI imports; Crystal remains locked
 * until a real map + strict combat/mission adapter + browser gates are integrated. */
import {serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';
import {flPetValid} from './forgottenPetEquipment';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenForWorld,flReadGreenWorldSaveForWorld,flRestoreGreenStateForWorld,type FlGreenSnapshot} from './forgottenWorldSave';
import {flReadWorld,flWorldHeroPreserved,flWorldGreenPreserved,type FlWorldV2,type FlTravellingHero,type FlDeadForestSaveAdapter,type FlActiveCapture} from './forgottenWorldTransition';
export interface FlCrystalSaveAdapter<C extends object>{
 readonly ready:boolean;
 create():C;
 read(value:unknown):C|null;
 leaveStatus(local:C):'ready'|'raid'|'bastion';
 preservesProgress(previous:C,next:C):boolean;
 /** Canonical final Titan *keeper claim*, never a kill alone or hero slot field. */
 titanClaimed(local:C):boolean;
}
export type FlCrystalRegion='green'|'deadforest'|'crystal';
export type FlCrystalWorld<D extends object,C extends object>=Omit<FlWorldV2<D>,'activeRegion'|'regions'>&{activeRegion:FlCrystalRegion;regions:{green:FlGreenSnapshot;deadforest?:D;crystal?:C}};
export type FlCrystalCapture<D extends object,C extends object>=FlActiveCapture<D>|{region:'crystal';local:C;hero:FlTravellingHero};
export type FlCrystalFailure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion'|'route';
type Result<D extends object,C extends object>={ok:true;world:FlCrystalWorld<D,C>}|{ok:false;reason:FlCrystalFailure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const localOnly=(v:unknown):v is Record<string,unknown>=>record(v)&&![...heroKeys,'v','activeRegion','revision','regions'].some(k=>Object.hasOwn(v,k));
const revision=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<Number.MAX_SAFE_INTEGER;
const greenPolicy=(green:FlGreenSnapshot,titan:boolean):FlHeroMilestones=>({unlockedSlots:titan?3:green.kills.king?2:1,lifestealUnlocked:false});
function greenEnvelope(hero:FlTravellingHero,local:FlGreenSnapshot,titan:boolean){
 const {pet,...shared}=hero;
 return flReadGreenWorldSaveForWorld(JSON.stringify({v:2,activeRegion:'green',hero:shared,regions:{green:local}}),greenPolicy(local,titan));
}
export function flReadCrystalWorld<D extends object,C extends object>(raw:string|null,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>):FlCrystalWorld<D,C>|null{
 if(!raw||raw.length>480000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  // Existing two-region and old Green v2 use the exact deployed reader/migration.
  if(!record(w)||!record(w.regions)||!Object.hasOwn(w.regions,'crystal'))return flReadWorld(raw,df);
  if(!df.ready||!crystal.ready||!exact(w,['v','revision','activeRegion','hero','regions'])||w.v!==2||!revision(w.revision)||
   (w.activeRegion!=='green'&&w.activeRegion!=='deadforest'&&w.activeRegion!=='crystal')||!record(w.hero)||!flWorldHeroKeysValid(w.hero,heroKeys)||!exact(w.regions,['green','deadforest','crystal'])||
   !localOnly(w.regions.green)||!localOnly(w.regions.deadforest)||!localOnly(w.regions.crystal))return null;
  const forest=df.read(w.regions.deadforest),mine=crystal.read(w.regions.crystal);
  if(!forest||!mine||!localOnly(forest)||!localOnly(mine)||df.entClaimed?.(forest)!==true||!flPetValid(w.hero.pet,true))return null;
  const g=greenEnvelope(w.hero as FlTravellingHero,w.regions.green as FlGreenSnapshot,crystal.titanClaimed(mine));
  if(!g||!g.regions.green.completed||g.regions.green.quest!==6||g.regions.green.defense!==3||g.regions.green.kills.king<1)return null;
  return {v:2,revision:w.revision,activeRegion:w.activeRegion as FlCrystalRegion,hero:{...g.hero,pet:w.hero.pet},regions:{green:g.regions.green,deadforest:forest,crystal:mine}};
 }catch{return null;}
}
export function flRestoreCrystalWorldGreen<D extends object,C extends object>(world:FlCrystalWorld<D,C>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>):FlState|null{
 const w=flReadCrystalWorld(JSON.stringify(world),df,crystal);if(!w)return null;
 const titan=!!w.regions.crystal&&crystal.titanClaimed(w.regions.crystal),g=greenEnvelope(w.hero,w.regions.green,titan);
 return g?flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,titan)):null;
}
export function flPrepareCrystalWorldCandidate<D extends object,C extends object>(world:FlCrystalWorld<D,C>,expectedRevision:number,capture:FlCrystalCapture<D,C>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,destination?:FlCrystalRegion):Result<D,C>{
 const invalid={ok:false,reason:'invalid'} as const;
 try{
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&!['green','deadforest','crystal'].includes(destination))return invalid;
  if(destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&((world.activeRegion==='green'&&destination==='crystal')||(world.activeRegion==='crystal'&&destination==='green')))return {ok:false,reason:'route'};
  if(destination==='deadforest'&&!df.ready||destination==='crystal'&&!crystal.ready)return {ok:false,reason:'locked'};
  const base=flReadCrystalWorld(JSON.stringify(world),df,crystal);if(!base||!revision(base.revision+1))return invalid;
  const cap=JSON.parse(JSON.stringify(capture)) as FlCrystalCapture<D,C>,regions={...base.regions};
  let hero:FlTravellingHero,green:FlGreenSnapshot;
  if(cap.region==='green'){
   // Green may kill its own King in this capture; later slots derive only from canonical Titan.
   const current=flMigrateGreenForWorld(serializeForgottenLands(cap.state),greenPolicy({...regions.green,kills:cap.state.kills},!!regions.crystal&&crystal.titanClaimed(regions.crystal)));
   if(!current||!flWorldGreenPreserved(base.regions.green,current.regions.green))return invalid;
   hero={...current.hero,pet:cap.pet===undefined?base.hero.pet:cap.pet};
   green=current.regions.green;
  }else{
   if(!record(cap.hero)||!flWorldHeroKeysValid(cap.hero,heroKeys)||!localOnly(cap.local))return invalid;
   if(cap.region==='deadforest'){
    const local=df.read(cap.local);if(!local||!localOnly(local)||!regions.deadforest||!df.preservesProgress(regions.deadforest,local))return invalid;
    regions.deadforest=local;
   }else{
    const local=crystal.read(cap.local);if(!crystal.ready||!local||!localOnly(local)||!regions.crystal||!crystal.preservesProgress(regions.crystal,local))return invalid;
    regions.crystal=local;
   }
   const g=greenEnvelope(cap.hero,regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal));
   if(!g)return invalid;hero={...g.hero,pet:cap.hero.pet};green=g.regions.green;
  }
  if(!flWorldHeroPreserved(base.hero,hero)||!flPetValid(hero.pet,!!regions.deadforest&&df.entClaimed?.(regions.deadforest)===true))return invalid;
  regions.green=green;
  if(destination!==undefined){
   if(cap.region==='green'){
    const g=greenEnvelope(hero,green,!!regions.crystal&&crystal.titanClaimed(regions.crystal));if(!g)return invalid;
    const restored=flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal)));if(!restored)return invalid;
    const status=flCanLeaveGreen(restored);if(status!=='ready')return {ok:false,reason:status};
    if(!regions.deadforest){const created=df.create();if(!localOnly(created))return invalid;const local=df.read(created);if(!local||!localOnly(local)||df.entClaimed?.(local)===true)return invalid;regions.deadforest=local;}
   }else if(cap.region==='deadforest'){
    const local=regions.deadforest!;const status=df.leaveStatus(local);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='crystal'){
     if(df.entClaimed?.(local)!==true)return {ok:false,reason:'unfinished'};
     if(!regions.crystal){const created=crystal.create();if(!localOnly(created))return invalid;const mine=crystal.read(created);if(!mine||!localOnly(mine)||crystal.titanClaimed(mine))return invalid;regions.crystal=mine;}
    }
   }else{
    const status=crystal.leaveStatus(regions.crystal!);if(status!=='ready')return {ok:false,reason:status};
   }
  }
  const candidate={v:2,revision:base.revision+1,activeRegion:destination??base.activeRegion,hero,regions};
  const verified=flReadCrystalWorld(JSON.stringify(candidate),df,crystal);
  return verified?{ok:true,world:verified}:invalid;
 }catch{return invalid;}
}
