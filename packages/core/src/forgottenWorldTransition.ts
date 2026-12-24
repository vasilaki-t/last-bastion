import {flPetValid,type FlPet} from './forgottenPetEquipment';
import {serializeForgottenLands,type FlState} from './forgottenLands';
import {FL_WORLD_HERO_KEYS,flWorldHeroKeysValid,flCanLeaveGreen,flMigrateGreenSave,flReadGreenWorldSave,flRestoreGreenState,type FlWorldGreenSave,type FlWorldHero,type FlGreenSnapshot} from './forgottenWorldSave';

/**
 * Validated two-region envelope used by the runtime storage boundary.
 * A production DF adapter must supply validated local snapshots and report ready only
 * after map, combat, mission and browser playthrough are all integrated and verified.
 * A canonical Dead Forest final claim is required to carry a pet.
 */
export type FlTravellingHero=FlWorldHero&{pet:FlPet|null};
export type FlPlayableRegion='green'|'deadforest';
export type FlWorldV2<D extends object>={v:2;revision:number;activeRegion:FlPlayableRegion;hero:FlTravellingHero;regions:{green:FlGreenSnapshot;deadforest?:D}};
export interface FlDeadForestSaveAdapter<D extends object>{
 readonly ready:boolean;
 create():D;
 /** Return a canonical local snapshot, null if invalid. Validate actual map/gates/object/mission/contract IDs. */
 read(value:unknown):D|null;
 /** Validate local departure (safe home or active return stone, no active threat/raid). */
 leaveStatus(local:D):'ready'|'raid'|'bastion';
 /** Compare validated snapshots: quest/claim/landmark/kill counters and local tick cannot go backwards. */
 preservesProgress(previous:D,next:D):boolean;
 /** True only for the canonical completed Ent mission, not a mob kill alone. */
 entClaimed?(local:D):boolean;
}
export type FlActiveCapture<D extends object>={region:'green';state:FlState;pet?:FlPet|null}|{region:'deadforest';local:D;hero:FlTravellingHero};
type Failure='invalid'|'stale'|'locked'|'same'|'unfinished'|'raid'|'bastion';
export type FlWorldCandidate<D extends object>={ok:true;world:FlWorldV2<D>}|{ok:false;reason:Failure};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const hasKeys=(r:Record<string,unknown>,keys:readonly string[])=>Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
const blankKeys=['v','revision','activeRegion','hero','regions'] as const;
const heroKeys=[...FL_WORLD_HERO_KEYS,'pet'];
const validRevision=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
const LOCAL_FORBIDDEN=[...heroKeys,'v','revision','activeRegion','regions'] as const;
const localOnly=(x:unknown):x is Record<string,unknown>=>record(x)&&LOCAL_FORBIDDEN.every(k=>!Object.hasOwn(x,k));
const migrate=<D extends object>(green:FlWorldGreenSave):FlWorldV2<D>=>({v:2,revision:0,activeRegion:'green',hero:{...green.hero,pet:null},regions:{green:green.regions.green}});

/** Existing v1 or the earlier Green-only v2 can migrate in memory; original bytes never change. */
export function flMigrateWorld<D extends object>(legacy:string|null):FlWorldV2<D>|null{
 const g=flMigrateGreenSave(legacy)??flReadGreenWorldSave(legacy);
 return g?migrate<D>(g):null;
}
function greenCheck(hero:FlTravellingHero,green:FlGreenSnapshot){
 const {pet,...oldHero}=hero;
 return flReadGreenWorldSave(JSON.stringify({v:2,activeRegion:'green',hero:oldHero,regions:{green}}));
}
export function flReadWorld<D extends object>(raw:string|null,adapter:FlDeadForestSaveAdapter<D>):FlWorldV2<D>|null{
 if(!raw||raw.length>320000)return null;
 try{
  const v:unknown=JSON.parse(raw);
  // Only migrate an old Green v2 when revision is actually absent. Invalid new saves
  // never fall back to older data; the storage layer may verify an exact v2 backup.
  if(record(v)&&v.v===2&&!Object.hasOwn(v,'revision')){
   const old=flReadGreenWorldSave(raw);return old?migrate<D>(old):null;
  }
  if(!record(v)||!hasKeys(v,blankKeys)||v.v!==2||!validRevision(v.revision)||(v.activeRegion!=='green'&&v.activeRegion!=='deadforest')||!record(v.hero)||!flWorldHeroKeysValid(v.hero,heroKeys)||!record(v.regions))return null;
  const hasDF=Object.hasOwn(v.regions,'deadforest');
  if(!hasKeys(v.regions,hasDF?['green','deadforest']:['green'])||!localOnly(v.regions.green)||v.activeRegion==='deadforest'&&!hasDF)return null;
  const green=greenCheck(v.hero as FlTravellingHero,v.regions.green as FlGreenSnapshot);
  if(!green)return null;
  let deadforest:D|null=null;
  if(hasDF){
   const g=green.regions.green;
   if(!adapter.ready||!g.completed||g.quest!==6||g.defense!==3||g.kills.king<1||!localOnly(v.regions.deadforest))return null;
   deadforest=adapter.read(v.regions.deadforest);
   if(!deadforest||!localOnly(deadforest))return null;
  }
  const ent=!!deadforest&&adapter.entClaimed?.(deadforest)===true;if(!flPetValid(v.hero.pet,ent))return null;
  return {v:2,revision:v.revision,activeRegion:v.activeRegion,hero:{...green.hero,pet:v.hero.pet},regions:{green:green.regions.green,...(deadforest?{deadforest}:{})}};
 }catch{return null;}
}
export function flRestoreWorldGreen<D extends object>(world:FlWorldV2<D>):FlState|null{
 const {pet,...hero}=world.hero;
 return flRestoreGreenState({v:2,activeRegion:'green',hero,regions:{green:world.regions.green}});
}
const retained=<T>(before:readonly T[],after:readonly T[])=>before.every(x=>after.includes(x));
export function flWorldHeroPreserved(a:FlTravellingHero,b:FlTravellingHero){
 return (!a.weaponCrit||!!b.weaponCrit)&&(!a.pet||!!b.pet&&retained(a.pet.upgrades,b.pet.upgrades))&&b.xp>=a.xp&&b.deaths>=a.deaths&&b.unlockedSlots>=a.unlockedSlots&&(!a.abilityUnlocked||b.abilityUnlocked)&&retained(a.owned,b.owned)&&retained(a.gear,b.gear)&&Object.entries(a.stats).every(([key,value])=>b.stats[key as keyof typeof b.stats]>=value)&&Object.entries(a.weaponLevels).every(([key,value])=>b.weaponLevels[key as keyof typeof b.weaponLevels]>=value);
}
function greenContractsPreserved(a:FlGreenSnapshot,b:FlGreenSnapshot){
 if(!retained(a.contracts.claimed,b.contracts.claimed))return false;
 const next=b.contracts.active;if(!next)return true;
 const old=a.contracts.active?.id===next.id?a.contracts.active:null;
 return next.startPatrol>=(old?.startPatrol??a.patrolRaids)&&Object.entries(next.startKills).every(([key,value])=>value>=(old?.startKills[key as keyof typeof next.startKills]??a.kills[key as keyof typeof a.kills]));
}
export function flWorldGreenPreserved(a:FlGreenSnapshot,b:FlGreenSnapshot){
 return b.tick>=a.tick&&b.quest>=a.quest&&b.watchQuest>=a.watchQuest&&b.defense>=a.defense&&b.patrolRaids>=a.patrolRaids&&(!a.completed||b.completed)&&retained(a.claimed,b.claimed)&&retained(a.breaks,b.breaks)&&retained(a.landmarks,b.landmarks)&&greenContractsPreserved(a,b)&&Object.entries(a.kills).every(([key,value])=>b.kills[key as keyof typeof b.kills]>=value)&&(['hp','armor','towers','guards'] as const).every(k=>b.fort[k]>=a.fort[k]);
}
const invalid=<D extends object>():FlWorldCandidate<D>=>({ok:false,reason:'invalid'});
function copyCapture<D extends object>(world:FlWorldV2<D>,capture:FlActiveCapture<D>,adapter:FlDeadForestSaveAdapter<D>):FlWorldV2<D>|null{
 if(capture.region!==world.activeRegion)return null;
 if(capture.region==='green'){
  const g=flMigrateGreenSave(serializeForgottenLands(capture.state));const pet=capture.pet===undefined?world.hero.pet:capture.pet;if(!flPetValid(pet,!!world.regions.deadforest&&adapter.entClaimed?.(world.regions.deadforest)===true)||!g||!flWorldHeroPreserved(world.hero,{...g.hero,pet})||!flWorldGreenPreserved(world.regions.green,g.regions.green))return null;
  return {...world,hero:{...g.hero,pet},regions:{...world.regions,green:g.regions.green}};
 }
 if(!adapter.ready||!localOnly(capture.local))return null;
 const local=adapter.read(capture.local);
 if(!local||!localOnly(local)||!world.regions.deadforest||!adapter.preservesProgress(world.regions.deadforest,local)||!record(capture.hero)||!flWorldHeroKeysValid(capture.hero,heroKeys)||!flPetValid(capture.hero.pet,adapter.entClaimed?.(local)===true))return null;
 // Validate shared hero against Green milestone; only two slots and locked lifesteal
 // are legal in the first two regions. For Crystal and beyond extract a standalone
 // shared hero validator from the existing Green-only reader before any unlock.
 const g=greenCheck(capture.hero,world.regions.green);if(!g||!flWorldHeroPreserved(world.hero,{...g.hero,pet:capture.hero.pet}))return null;
 return {...world,hero:{...g.hero,pet:capture.hero.pet},regions:{...world.regions,deadforest:local}};
}

/** Prepare a save or transition from one exact active region and revision.
 * No mutation/await/storage/write, no timers and no rewards. The caller must compare
 * actual stored bytes against its remembered original before writing the candidate,
 * and swap rendering/active state only after the write and readback succeed.
 */
export function flPrepareWorldCandidate<D extends object>(world:FlWorldV2<D>,expectedRevision:number,capture:FlActiveCapture<D>,adapter:FlDeadForestSaveAdapter<D>,destination?:FlPlayableRegion):FlWorldCandidate<D>{
 try{
  if(destination!==undefined&&destination!=='green'&&destination!=='deadforest')return invalid();
  if(world.revision!==expectedRevision||capture.region!==world.activeRegion)return {ok:false,reason:'stale'};
  if(destination!==undefined&&destination===world.activeRegion)return {ok:false,reason:'same'};
  if(destination!==undefined&&!adapter.ready)return {ok:false,reason:'locked'};
  const base=flReadWorld(JSON.stringify(world),adapter);
  if(!base||!validRevision(base.revision+1))return invalid();
  // Clone externally supplied capture before passing to the adapter; even a decoder
  // which normalizes input in place cannot change the current game on failure.
  const captured=copyCapture(base,JSON.parse(JSON.stringify(capture)) as FlActiveCapture<D>,adapter);
  if(!captured)return invalid();
  if(destination==='deadforest'){
   const current=flRestoreWorldGreen(captured);if(!current)return invalid();
   const status=flCanLeaveGreen(current);if(status!=='ready')return {ok:false,reason:status};
   const visited=captured.regions.deadforest;
   if(!visited){const created=adapter.create();if(!localOnly(created))return invalid();const validated=adapter.read(created);if(!validated||!localOnly(validated))return invalid();captured.regions.deadforest=validated;}
   captured.activeRegion='deadforest';
  }else if(destination==='green'){
   if(!captured.regions.deadforest)return invalid();
   const status=adapter.leaveStatus(captured.regions.deadforest);if(status!=='ready')return {ok:false,reason:status};
   captured.activeRegion='green';
  }
  captured.revision=base.revision+1;
  const verified=flReadWorld(JSON.stringify(captured),adapter);
  return verified?{ok:true,world:verified}:invalid();
 }catch{return invalid();}
}
