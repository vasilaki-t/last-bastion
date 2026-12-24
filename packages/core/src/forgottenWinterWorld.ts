import {FL_LIFESTEAL_MAX_STAT} from './forgottenCombatRules';
/** Inactive fifth-region envelope: canonical Dragon keeper unlock, older readers unchanged. */
import {serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';
import {flPetValid} from './forgottenPetEquipment';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenForWorld,flReadGreenWorldSaveForWorld,flRestoreGreenStateForWorld,type FlGreenSnapshot} from './forgottenWorldSave';
import {flWorldHeroPreserved,flWorldGreenPreserved,type FlWorldV2,type FlTravellingHero,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import {type FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import {flReadMarshWorld,type FlMarshSaveAdapter,type FlMarshCapture} from './forgottenMarshWorld';
export interface FlWinterSaveAdapter<W extends object>{
 readonly ready:boolean;
 create():W;
 read(value:unknown):W|null;
 leaveStatus(local:W):'ready'|'raid'|'bastion';
 preservesProgress(previous:W,next:W):boolean;
 /** Canonical final Ice Dragon *keeper claim*, never a kill alone or hero slot field. */
 dragonClaimed(local:W):boolean;
}
export type FlWinterRegion='green'|'deadforest'|'crystal'|'marsh'|'winter';
export type FlWinterWorld<D extends object,C extends object,M extends object,W extends object>=Omit<FlWorldV2<D>,'activeRegion'|'regions'>&{activeRegion:FlWinterRegion;regions:{green:FlGreenSnapshot;deadforest?:D;crystal?:C;marsh?:M;winter?:W}};
export type FlWinterCapture<D extends object,C extends object,M extends object,W extends object>=FlMarshCapture<D,C,M>|{region:'winter';local:W;hero:FlTravellingHero};
export type FlWinterFailure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion'|'route';
type Result<D extends object,C extends object,M extends object,W extends object>={ok:true;world:FlWinterWorld<D,C,M,W>}|{ok:false;reason:FlWinterFailure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const localOnly=(v:unknown):v is Record<string,unknown>=>record(v)&&![...heroKeys,'v','activeRegion','revision','regions'].some(k=>Object.hasOwn(v,k));
const revision=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<Number.MAX_SAFE_INTEGER;
const greenPolicy=(green:FlGreenSnapshot,titan:boolean,curse=false,dragon=false):FlHeroMilestones=>({unlockedSlots:dragon?4:titan?3:green.kills.king?2:1,lifestealUnlocked:curse});
function greenEnvelope(hero:FlTravellingHero,local:FlGreenSnapshot,titan:boolean,curse=false,dragon=false){
 const {pet,...shared}=hero;
 return flReadGreenWorldSaveForWorld(JSON.stringify({v:2,activeRegion:'green',hero:shared,regions:{green:local}}),greenPolicy(local,titan,curse,dragon));
}
export function flReadWinterWorld<D extends object,C extends object,M extends object,W extends object>(raw:string|null,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>):FlWinterWorld<D,C,M,W>|null{
 if(!raw||raw.length>800000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  // Existing four-region, three-region, two-region and old Green v2 use the exact deployed reader/migration.
  if(!record(w)||!record(w.regions)||!Object.hasOwn(w.regions,'winter'))return flReadMarshWorld(raw,df,crystal,marsh);
  if(!df.ready||!crystal.ready||!marsh.ready||!winter.ready||!exact(w,['v','revision','activeRegion','hero','regions'])||w.v!==2||!revision(w.revision)||
   (w.activeRegion!=='green'&&w.activeRegion!=='deadforest'&&w.activeRegion!=='crystal'&&w.activeRegion!=='marsh'&&w.activeRegion!=='winter')||!record(w.hero)||!flWorldHeroKeysValid(w.hero,heroKeys)||!exact(w.regions,['green','deadforest','crystal','marsh','winter'])||
   !localOnly(w.regions.green)||!localOnly(w.regions.deadforest)||!localOnly(w.regions.crystal)||!localOnly(w.regions.marsh)||!localOnly(w.regions.winter))return null;
  const forest=df.read(w.regions.deadforest),mine=crystal.read(w.regions.crystal),swamp=marsh.read(w.regions.marsh),frost=winter.read(w.regions.winter);
  if(!forest||!mine||!swamp||!frost||!localOnly(frost)||!marsh.necromancerClaimed(swamp)||!localOnly(swamp)||!crystal.titanClaimed(mine)||!localOnly(forest)||!localOnly(mine)||df.entClaimed?.(forest)!==true||!flPetValid(w.hero.pet,true))return null;
  const g=greenEnvelope(w.hero as FlTravellingHero,w.regions.green as FlGreenSnapshot,true,true,winter.dragonClaimed(frost));
  if(!g||g.hero.stats.lifesteal<1||g.hero.stats.lifesteal>FL_LIFESTEAL_MAX_STAT||!g.regions.green.completed||g.regions.green.quest!==6||g.regions.green.defense!==3||g.regions.green.kills.king<1)return null;
  return {v:2,revision:w.revision,activeRegion:w.activeRegion as FlWinterRegion,hero:{...g.hero,pet:w.hero.pet},regions:{green:g.regions.green,deadforest:forest,crystal:mine,marsh:swamp,winter:frost}};
 }catch{return null;}
}
export function flRestoreWinterWorldGreen<D extends object,C extends object,M extends object,W extends object>(world:NoInfer<FlWinterWorld<D,C,M,W>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>):FlState|null{
 const w=flReadWinterWorld(JSON.stringify(world),df,crystal,marsh,winter);if(!w)return null;
 const titan=!!w.regions.crystal&&crystal.titanClaimed(w.regions.crystal),curse=!!w.regions.marsh&&marsh.necromancerClaimed(w.regions.marsh),dragon=!!w.regions.winter&&winter.dragonClaimed(w.regions.winter),g=greenEnvelope(w.hero,w.regions.green,titan,curse,dragon);
 return g?flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,titan,curse,dragon)):null;
}
export function flPrepareWinterWorldCandidate<D extends object,C extends object,M extends object,W extends object>(world:NoInfer<FlWinterWorld<D,C,M,W>>,expectedRevision:number,capture:NoInfer<FlWinterCapture<D,C,M,W>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,destination?:FlWinterRegion):Result<D,C,M,W>{
 const invalid={ok:false,reason:'invalid'} as const;
 try{
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&!['green','deadforest','crystal','marsh','winter'].includes(destination))return invalid;
  if(destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&Math.abs(['green','deadforest','crystal','marsh','winter'].indexOf(world.activeRegion)-['green','deadforest','crystal','marsh','winter'].indexOf(destination))!==1)return {ok:false,reason:'route'};
  if(destination==='deadforest'&&!df.ready||destination==='crystal'&&!crystal.ready||destination==='marsh'&&!marsh.ready||destination==='winter'&&!winter.ready)return {ok:false,reason:'locked'};
  const base=flReadWinterWorld(JSON.stringify(world),df,crystal,marsh,winter);if(!base||!revision(base.revision+1))return invalid;
  const cap=JSON.parse(JSON.stringify(capture)) as FlWinterCapture<D,C,M,W>,regions={...base.regions};
  let hero:FlTravellingHero,green:FlGreenSnapshot;
  if(cap.region==='green'){
   // Green may kill its own King in this capture; later slots derive only from canonical Titan.
   const current=flMigrateGreenForWorld(serializeForgottenLands(cap.state),greenPolicy({...regions.green,kills:cap.state.kills},!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter)));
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
   }else if(cap.region==='marsh'){
    const local=marsh.read(cap.local);if(!marsh.ready||!local||!localOnly(local)||!regions.marsh||!marsh.preservesProgress(regions.marsh,local))return invalid;
    regions.marsh=local;
   }else{
    const local=winter.read(cap.local);if(!winter.ready||!local||!localOnly(local)||!regions.winter||!winter.preservesProgress(regions.winter,local))return invalid;
    regions.winter=local;
   }
   const g=greenEnvelope(cap.hero,regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter));
   if(!g)return invalid;hero={...g.hero,pet:cap.hero.pet};green=g.regions.green;
  }
  if(!flWorldHeroPreserved(base.hero,hero)||!flPetValid(hero.pet,!!regions.deadforest&&df.entClaimed?.(regions.deadforest)===true))return invalid;
  regions.green=green;
  if(destination!==undefined){
   if(cap.region==='green'){
    const g=greenEnvelope(hero,green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter));if(!g)return invalid;
    const restored=flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter)));if(!restored)return invalid;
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
   }else if(cap.region==='marsh'){
    const status=marsh.leaveStatus(regions.marsh!);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='winter'){
     if(!marsh.necromancerClaimed(regions.marsh!))return {ok:false,reason:'unfinished'};
     if(!regions.winter){const created=winter.create();if(!localOnly(created))return invalid;const frost=winter.read(created);if(!frost||!localOnly(frost)||winter.dragonClaimed(frost))return invalid;regions.winter=frost;}
    }
   }else{const status=winter.leaveStatus(regions.winter!);if(status!=='ready')return {ok:false,reason:status};}
  }
  const candidate={v:2,revision:base.revision+1,activeRegion:destination??base.activeRegion,hero,regions};
  const verified=flReadWinterWorld(JSON.stringify(candidate),df,crystal,marsh,winter);
  return verified?{ok:true,world:verified}:invalid;
 }catch{return invalid;}
}
