import {FL_LIFESTEAL_MAX_STAT} from './forgottenCombatRules';
/** Inactive seven-region v3 envelope: canonical Chaos keeper unlock; no rebirth/reset action. */
import {serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';
import {flPetValid} from './forgottenPetEquipment';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenForWorld,flReadGreenWorldSaveForWorld,flRestoreGreenStateForWorld,type FlGreenSnapshot} from './forgottenWorldSave';
import {flWorldHeroPreserved,flWorldGreenPreserved,type FlWorldV2,type FlTravellingHero,type FlDeadForestSaveAdapter} from './forgottenWorldTransition';
import {type FlCrystalSaveAdapter} from './forgottenCrystalWorld';
import {type FlMarshSaveAdapter} from './forgottenMarshWorld';
import {type FlWinterSaveAdapter} from './forgottenWinterWorld';
import {flReadFireWorld,type FlFireSaveAdapter,type FlFireCapture} from './forgottenFireWorld';
export interface FlChaosSaveAdapter<K extends object>{
 readonly ready:boolean;
 create():K;
 read(value:unknown):K|null;
 leaveStatus(local:K):'ready'|'raid'|'bastion';
 preservesProgress(previous:K,next:K):boolean;
 /** Canonical final Chaos keeper claim, never a kill alone or hero slot field. */
 chaosClaimed(local:K):boolean;
}
export type FlChaosRegion='green'|'deadforest'|'crystal'|'marsh'|'winter'|'fire'|'chaos';
export type FlChaosWorld<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=Omit<FlWorldV2<D>,'v'|'activeRegion'|'regions'>&{v:2|3;activeRegion:FlChaosRegion;regions:{green:FlGreenSnapshot;deadforest?:D;crystal?:C;marsh?:M;winter?:W;fire?:F;chaos?:K}};
export type FlChaosCapture<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>=FlFireCapture<D,C,M,W,F>|{region:'chaos';local:K;hero:FlTravellingHero};
export type FlChaosFailure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion'|'route';
type Result<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>={ok:true;world:FlChaosWorld<D,C,M,W,F,K>}|{ok:false;reason:FlChaosFailure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const localOnly=(v:unknown):v is Record<string,unknown>=>record(v)&&![...heroKeys,'v','activeRegion','revision','regions'].some(k=>Object.hasOwn(v,k));
const revision=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<Number.MAX_SAFE_INTEGER;
const greenPolicy=(green:FlGreenSnapshot,titan:boolean,curse=false,dragon=false,demon=false,chaosFinal=false):FlHeroMilestones=>({unlockedSlots:chaosFinal?5:dragon?4:titan?3:green.kills.king?2:1,lifestealUnlocked:curse,legendaryUnlocked:demon});
function greenEnvelope(hero:FlTravellingHero,local:FlGreenSnapshot,titan:boolean,curse=false,dragon=false,demon=false,chaosFinal=false){
 const {pet,...shared}=hero;
 return flReadGreenWorldSaveForWorld(JSON.stringify({v:2,activeRegion:'green',hero:shared,regions:{green:local}}),greenPolicy(local,titan,curse,dragon,demon,chaosFinal));
}
export function flReadChaosWorld<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(raw:string|null,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>):FlChaosWorld<D,C,M,W,F,K>|null{
 if(!raw||raw.length>1120000)return null;
 try{
  const w:unknown=JSON.parse(raw);
  // Existing six-region and all older worlds use the exact deployed reader/migration.
  if(!record(w)||!record(w.regions)||!Object.hasOwn(w.regions,'chaos'))return flReadFireWorld(raw,df,crystal,marsh,winter,fire);
  if(!df.ready||!crystal.ready||!marsh.ready||!winter.ready||!fire.ready||!chaos.ready||!exact(w,['v','revision','activeRegion','hero','regions'])||w.v!==3||!revision(w.revision)||
   (w.activeRegion!=='green'&&w.activeRegion!=='deadforest'&&w.activeRegion!=='crystal'&&w.activeRegion!=='marsh'&&w.activeRegion!=='winter'&&w.activeRegion!=='fire'&&w.activeRegion!=='chaos')||!record(w.hero)||!flWorldHeroKeysValid(w.hero,heroKeys)||!exact(w.regions,['green','deadforest','crystal','marsh','winter','fire','chaos'])||
   !localOnly(w.regions.green)||!localOnly(w.regions.deadforest)||!localOnly(w.regions.crystal)||!localOnly(w.regions.marsh)||!localOnly(w.regions.winter)||!localOnly(w.regions.fire)||!localOnly(w.regions.chaos))return null;
  const forest=df.read(w.regions.deadforest),mine=crystal.read(w.regions.crystal),swamp=marsh.read(w.regions.marsh),frost=winter.read(w.regions.winter),lava=fire.read(w.regions.fire),rift=chaos.read(w.regions.chaos);
  if(!forest||!mine||!swamp||!frost||!lava||!rift||!localOnly(rift)||!fire.demonClaimed(lava)||!localOnly(lava)||!winter.dragonClaimed(frost)||!localOnly(frost)||!marsh.necromancerClaimed(swamp)||!localOnly(swamp)||!crystal.titanClaimed(mine)||!localOnly(forest)||!localOnly(mine)||df.entClaimed?.(forest)!==true||!flPetValid(w.hero.pet,true))return null;
  const demon=true,g=greenEnvelope(w.hero as FlTravellingHero,w.regions.green as FlGreenSnapshot,true,true,true,demon,chaos.chaosClaimed(rift));
  if(!g||g.hero.gear.includes('emberMantle')!==demon||g.hero.stats.lifesteal<1||g.hero.stats.lifesteal>FL_LIFESTEAL_MAX_STAT||!g.regions.green.completed||g.regions.green.quest!==6||g.regions.green.defense!==3||g.regions.green.kills.king<1)return null;
  return {v:3,revision:w.revision,activeRegion:w.activeRegion as FlChaosRegion,hero:{...g.hero,pet:w.hero.pet},regions:{green:g.regions.green,deadforest:forest,crystal:mine,marsh:swamp,winter:frost,fire:lava,chaos:rift}};
 }catch{return null;}
}
export function flRestoreChaosWorldGreen<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(world:NoInfer<FlChaosWorld<D,C,M,W,F,K>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>):FlState|null{
 const w=flReadChaosWorld(JSON.stringify(world),df,crystal,marsh,winter,fire,chaos);if(!w)return null;
 const titan=!!w.regions.crystal&&crystal.titanClaimed(w.regions.crystal),curse=!!w.regions.marsh&&marsh.necromancerClaimed(w.regions.marsh),dragon=!!w.regions.winter&&winter.dragonClaimed(w.regions.winter),demon=!!w.regions.fire&&fire.demonClaimed(w.regions.fire),chaosFinal=!!w.regions.chaos&&chaos.chaosClaimed(w.regions.chaos),g=greenEnvelope(w.hero,w.regions.green,titan,curse,dragon,demon,chaosFinal);
 return g?flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,titan,curse,dragon,demon,chaosFinal)):null;
}
export function flPrepareChaosWorldCandidate<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(world:NoInfer<FlChaosWorld<D,C,M,W,F,K>>,expectedRevision:number,capture:NoInfer<FlChaosCapture<D,C,M,W,F,K>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>,destination?:FlChaosRegion):Result<D,C,M,W,F,K>{
 const invalid={ok:false,reason:'invalid'} as const;
 try{
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&!['green','deadforest','crystal','marsh','winter','fire','chaos'].includes(destination))return invalid;
  if(destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&Math.abs(['green','deadforest','crystal','marsh','winter','fire','chaos'].indexOf(world.activeRegion)-['green','deadforest','crystal','marsh','winter','fire','chaos'].indexOf(destination))!==1)return {ok:false,reason:'route'};
  if(destination==='deadforest'&&!df.ready||destination==='crystal'&&!crystal.ready||destination==='marsh'&&!marsh.ready||destination==='winter'&&!winter.ready||destination==='fire'&&!fire.ready||destination==='chaos'&&!chaos.ready)return {ok:false,reason:'locked'};
  const base=flReadChaosWorld(JSON.stringify(world),df,crystal,marsh,winter,fire,chaos);if(!base||!revision(base.revision+1))return invalid;
  const cap=JSON.parse(JSON.stringify(capture)) as FlChaosCapture<D,C,M,W,F,K>,regions={...base.regions};
  let hero:FlTravellingHero,green:FlGreenSnapshot;
  if(cap.region==='green'){
   // Green may kill its own King in this capture; later slots derive only from canonical Titan.
   const current=flMigrateGreenForWorld(serializeForgottenLands(cap.state),greenPolicy({...regions.green,kills:cap.state.kills},!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire),!!regions.chaos&&chaos.chaosClaimed(regions.chaos)));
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
   }else if(cap.region==='fire'){
    const local=fire.read(cap.local);if(!fire.ready||!local||!localOnly(local)||!regions.fire||!fire.preservesProgress(regions.fire,local))return invalid;
    regions.fire=local;
   }else{
    const local=chaos.read(cap.local);if(!chaos.ready||!local||!localOnly(local)||!regions.chaos||!chaos.preservesProgress(regions.chaos,local))return invalid;
    regions.chaos=local;
   }
   const g=greenEnvelope(cap.hero,regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire),!!regions.chaos&&chaos.chaosClaimed(regions.chaos));
   if(!g)return invalid;hero={...g.hero,pet:cap.hero.pet};green=g.regions.green;
  }
  if(!flWorldHeroPreserved(base.hero,hero)||!flPetValid(hero.pet,!!regions.deadforest&&df.entClaimed?.(regions.deadforest)===true))return invalid;
  regions.green=green;
  if(destination!==undefined){
   if(cap.region==='green'){
    const g=greenEnvelope(hero,green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire),!!regions.chaos&&chaos.chaosClaimed(regions.chaos));if(!g)return invalid;
    const restored=flRestoreGreenStateForWorld(g,greenPolicy(g.regions.green,!!regions.crystal&&crystal.titanClaimed(regions.crystal),!!regions.marsh&&marsh.necromancerClaimed(regions.marsh),!!regions.winter&&winter.dragonClaimed(regions.winter),!!regions.fire&&fire.demonClaimed(regions.fire),!!regions.chaos&&chaos.chaosClaimed(regions.chaos)));if(!restored)return invalid;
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
   }else if(cap.region==='fire'){
    const status=fire.leaveStatus(regions.fire!);if(status!=='ready')return {ok:false,reason:status};
    if(destination==='chaos'){
     if(!fire.demonClaimed(regions.fire!))return {ok:false,reason:'unfinished'};
     if(!regions.chaos){const created=chaos.create();if(!localOnly(created))return invalid;const rift=chaos.read(created);if(!rift||!localOnly(rift)||chaos.chaosClaimed(rift))return invalid;regions.chaos=rift;}
    }
   }else{const status=chaos.leaveStatus(regions.chaos!);if(status!=='ready')return {ok:false,reason:status};}
  }
  const candidate={v:regions.chaos?3:2,revision:base.revision+1,activeRegion:destination??base.activeRegion,hero,regions};
  const verified=flReadChaosWorld(JSON.stringify(candidate),df,crystal,marsh,winter,fire,chaos);
  return verified?{ok:true,world:verified}:invalid;
 }catch{return invalid;}
}

/** Eligibility is derived only from an already validated v3 envelope; no action or reset. */
export function flChaosRebirthEligible<D extends object,C extends object,M extends object,W extends object,F extends object,K extends object>(world:NoInfer<FlChaosWorld<D,C,M,W,F,K>>,df:FlDeadForestSaveAdapter<D>,crystal:FlCrystalSaveAdapter<C>,marsh:FlMarshSaveAdapter<M>,winter:FlWinterSaveAdapter<W>,fire:FlFireSaveAdapter<F>,chaos:FlChaosSaveAdapter<K>){const w=flReadChaosWorld(JSON.stringify(world),df,crystal,marsh,winter,fire,chaos);return !!w&&w.v===3&&!!w.regions.chaos&&chaos.chaosClaimed(w.regions.chaos);}
