import {FL_LIFESTEAL_MAX_STAT} from './forgottenCombatRules';
/** Inactive sixth-region envelope: canonical Demon keeper award, no fifth weapon. */
import {serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';
import {flPetValid} from './forgottenPetEquipment';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenForWorld,flReadGreenWorldSaveForWorld,flRestoreGreenStateForWorld,type FlGreenSnapshot} from './forgottenWorldSave';
import {flWorldHeroPreserved,flWorldGreenPreserved,type FlWorldV2,type FlTravellingHero,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import {type FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import {type FlMarshSaveAdapter} from './forgottenMarshWorld';
import {flReadWinterWorld,type FlWinterSaveAdapter,type FlWinterCapture} from './forgottenWinterWorld';
export interface FlFireSaveAdapter<F extends object>{
 readonly ready:boolean;
 create():F;
 read(value:unknown):F|null;
 leaveStatus(local:F):'ready'|'raid'|'bastion';
 preservesProgress(previous:F,next:F):boolean;
 /** Canonical final Demon *keeper claim*, never a kill alone or hero gear field. */
 demonClaimed(local:F):boolean;
}
export type FlFireRegion='green'|'deadforest'|'crystal'|'marsh'|'winter'|'fire';
export type FlFireWorld<D extends object,C extends object,M extends object,W extends object,F extends object>=Omit<FlWorldV2<D>,'activeRegion'|'regions'>&{activeRegion:FlFireRegion;regions:{green:FlGreenSnapshot;deadforest?:D;crystal?:C;marsh?:M;winter?:W;fire?:F}};
export type FlFireCapture<D extends object,C extends object,M extends object,W extends object,F extends object>=FlWinterCapture<D,C,M,W>|{region:'fire';local:F;hero:FlTravellingHero};
export type FlFireFailure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion'|'route';
type Result<D extends object,C extends object,M extends object,W extends object,F extends object>={ok:true;world:FlFireWorld<D,C,M,W,F>}|{ok:false;reason:FlFireFailure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const localOnly=(v:unknown):v is Record<string,unknown>=>record(v)&&![...heroKeys,'v','activeRegion','revision','regions'].some(k=>Object.hasOwn(v,k));
const revision=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<Number.MAX_SAFE_INTEGER;
const greenPolicy=(green:FlGreenSnapshot,titan:boolean,curse=false,dragon=false,demon=false):FlHeroMilestones=>({unlockedSlots:dragon?4:titan?3:green.kills.king?2:1,lifestealUnlocked:curse,legendaryUnlocked:demon});
function greenEnvelope(hero:FlTravellingHero,local:FlGreenSnapshot,titan:boolean,curse=false,dragon=false,demon=false){
 const {pet,...shared}=hero;
 return flReadGreenWorldSaveForWorld(JSON.stringify({v:2,activeRegion:'green',hero:shared,regions:{green:local}}),greenPolicy(local,titan,curse,dragon,demon));
}
export function flReadFireWorld<D extends object,C extends object,M extends object,W extends object,F extends object>(raw:string|null,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>):FlFireWorld<D,C,M,W,F>|null{
 if(!raw||raw.length>960000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  // Existing five-region and all older worlds use the exact deployed reader/migration.
  if(!record(w)||!record(w.regions)||!Object.hasOwn(w.regions,'fire'))return flReadWinterWorld(raw,df,crystal,marsh,winter);
  if(!df.ready||!crystal.ready||!marsh.ready||!winter.ready||!fire.ready||!exact(w,['v','revision','activeRegion','hero','regions'])||w.v!==2||!revision(w.revision)||
   (w.activeRegion!=='green'&&w.activeRegion!=='deadforest'&&w.activeRegion!=='crystal'&&w.activeRegion!=='marsh'&&w.activeRegion!=='winter'&&w.activeRegion!=='fire')||!record(w.hero)||!flWorldHeroKeysValid(w.hero,heroKeys)||!exact(w.regions,['green','deadforest','crystal','marsh','winter','fire'])||
   !localOnly(w.regions.green)||!localOnly(w.regions.deadforest)||!localOnly(w.regions.crystal)||!localOnly(w.regions.marsh)||!localOnly(w.regions.winter)||!localOnly(w.regions.fire))return null;
  const forest=df.read(w.regions.deadforest),mine=crystal.read(w.regions.crystal),swamp=marsh.read(w.regions.marsh),frost=winter.read(w.regions.winter),lava=fire.read(w.regions.fire);
  if(!forest||!mine||!swamp||!frost||!lava||!localOnly(lava)||!winter.dragonClaimed(frost)||!localOnly(frost)||!marsh.necromancerClaimed(swamp)||!localOnly(swamp)||!crystal.titanClaimed(mine)||!localOnly(forest)||!localOnly(mine)||df.entClaimed?.(forest)!==true||!flPetValid(w.hero.pet,true))return null;
  const demon=fire.demonClaimed(lava),g=greenEnvelope(w.hero as FlTravellingHero,w.regions.green as FlGreenSnapshot,true,true,true,demon);
  if(!g||g.hero.gear.includes('emberMantle')!==demon||g.hero.stats.lifesteal<1||g.hero.stats.lifesteal>FL_LIFESTEAL_MAX_STAT||!g.regions.green.completed||g.regions.green.quest!==6||g.regions.green.defense!==3||g.regions.green.kills.king<1)return null;
  return {v:2,revision:w.revision,activeRegion:w.activeRegion as FlFireRegion,hero:{...g.hero,pet:w.hero.pet},regions:{green:g.regions.green,deadforest:forest,crystal:mine,marsh:swamp,winter:frost,fire:lava}};
 }catch{return null;}
}
export function flRestoreFireWorldGreen<D extends object,C extends object,M extends object,W extends object,F extends object>(world:NoInfer<FlFireWorld<D,C,M,W,F>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>):FlState|null{
 const w=flReadFireWorld(JSON.stringify(world),df,crystal,marsh,winter,fire);if(!w)return null;
 const titan=!!w.regions.crystal&&crystal.titanClaimed(w.regions.crystal),curse=!!w.regions.marsh&&marsh.necromancerClaimed(w.regions.marsh),dragon=!!w.regions.winter&&winter.dragonClaimed(w.regions.winter),demon=!!w.regions.fire&&fire.demonClaimed(w.regions.fire),g=greenEnvelope(w.hero,w.regions.green,titan,curse,dragon,demon);
 return g?flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,titan,curse,dragon,demon)):null;
}
export function flPrepareFireWorldCandidate<D extends object,C extends object,M extends object,W extends object,F extends object>(world:NoInfer<FlFireWorld<D,C,M,W,F>>,expectedRevision:number,capture:NoInfer<FlFireCapture<D,C,M,W,F>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,destination?:FlFireRegion):Result<D,C,M,W,F>{
 const invalid={ok:false,reason:'invalid'} as const;
 try{
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&!['green','deadforest','crystal','marsh','winter','fire'].includes(destination))return invalid;
  if(destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&Math.abs(['green','deadforest','crystal','marsh','winter','fire'].indexOf(world.activeRegion)-['green','deadforest','crystal','marsh','winter','fire'].indexOf(destination))!==1)return {ok:false,reason:'route'};
  if(destination==='deadforest'&&!df.ready||destination==='crystal'&&!crystal.ready||destination==='marsh'&&!marsh.ready||destination==='winter'&&!winter.ready||destination==='fire'&&!fire.ready)return {ok:false,reason:'locked'};
  const base=flReadFireWorld(JSON.stringify(world),df,crystal,marsh,winter,fire);if(!base||!revision(base.revision+1))return invalid;
  const cap=JSON.parse(JSON.stringify(capture)) as FlFireCapture<D,C,M,W,F>,regions={...base.regions};
  let hero:FlTravellingHero,green:FlGreenSnapshot;
  if(cap.region==='green'){
   // Green may kill its own King in this capture; later slots derive only from canonical Titan.
   const current=flMigrateGreenForWorld(serializeForgottenLands(cap.state),greenPolicy({...regions.green,kills:cap.state.kills},!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire)));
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
   }else if(cap.region==='winter'){
    const local=winter.read(cap.local);if(!winter.ready||!local||!localOnly(local)||!regions.winter||!winter.preservesProgress(regions.winter,local))return invalid;
    regions.winter=local;
   }else{
    const local=fire.read(cap.local);if(!fire.ready||!local||!localOnly(local)||!regions.fire||!fire.preservesProgress(regions.fire,local))return invalid;
    regions.fire=local;
   }
   const g=greenEnvelope(cap.hero,regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire));
   if(!g)return invalid;hero={...g.hero,pet:cap.hero.pet};green=g.regions.green;
  }
  if(!flWorldHeroPreserved(base.hero,hero)||!flPetValid(hero.pet,!!regions.deadforest&&df.entClaimed?.(regions.deadforest)===true))return invalid;
  regions.green=green;
  if(destination!==undefined){
   if(cap.region==='green'){
    const g=greenEnvelope(hero,green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire));if(!g)return invalid;
    const restored=flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire)));if(!restored)return invalid;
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
   }else if(cap.region==='winter'){
    const status=winter.leaveStatus(regions.winter!);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='fire'){
     if(!winter.dragonClaimed(regions.winter!))return {ok:false,reason:'unfinished'};
     if(!regions.fire){const created=fire.create();if(!localOnly(created))return invalid;const lava=fire.read(created);if(!lava||!localOnly(lava)||fire.demonClaimed(lava))return invalid;regions.fire=lava;}
    }
   }else{const status=fire.leaveStatus(regions.fire!);if(status!=='ready')return {ok:false,reason:status};}
  }
  const candidate={v:2,revision:base.revision+1,activeRegion:destination??base.activeRegion,hero,regions};
  const verified=flReadFireWorld(JSON.stringify(candidate),df,crystal,marsh,winter,fire);
  return verified?{ok:true,world:verified}:invalid;
 }catch{return invalid;}
}
