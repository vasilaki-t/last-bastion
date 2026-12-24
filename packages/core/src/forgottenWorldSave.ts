import {FL_HOME,FL_REGIONS,flDistance,readForgottenLands,readForgottenGreenForWorld,serializeForgottenLands,type FlHeroMilestones,type FlState} from './forgottenLands';

/**
 * Inactive migration seam for the multi-region world; not used by current runtime.
 * A region owns its simulation clock, progress, coordinate grid and all encounters.
 * The travelling hero/cooldowns/currencies exist exactly once, not per region.
 */
export const FORGOTTEN_WORLD_SAVE_KEY='lb_forgotten_world_v2';
export const FL_WORLD_HERO_KEYS=['hp','stats','xp','gold','ore','wood','crystals','souls','shards','pots','weaponLevels','gear','abilityUnlocked','abilityCd','returnCd','dodgeCd','owned','slots','unlockedSlots','weaponCd','weaponCrit','staffSpecialization','deaths'] as const satisfies readonly (keyof FlState)[];
type WorldHeroKey=(typeof FL_WORLD_HERO_KEYS)[number];
export type FlWorldHero=Pick<FlState,WorldHeroKey>;
export type FlGreenSnapshot=Omit<FlState,WorldHeroKey|'v'>;
export type FlWorldRegionId=(typeof FL_REGIONS)[number]['id'];
export type FlWorldGreenSave={v:2;activeRegion:'green';hero:FlWorldHero;regions:{green:FlGreenSnapshot}};

/** The existing v1 reader performs all migrations and validation first. */
export function flMigrateGreenSave(raw:string|null):FlWorldGreenSave|null{
 return splitGreenState(readForgottenLands(raw));
}
/** Inactive future-world save seam; only canonical regional milestone policy may call it. */
export function flMigrateGreenForWorld(raw:string|null,milestones:FlHeroMilestones):FlWorldGreenSave|null{
 return splitGreenState(readForgottenGreenForWorld(raw,milestones));
}
function splitGreenState(state:FlState|null):FlWorldGreenSave|null{
 if(!state)return null;
 const {v,hp,stats,xp,gold,ore,wood,crystals,souls,shards,pots,weaponLevels,gear,abilityUnlocked,abilityCd,returnCd,dodgeCd,owned,slots,unlockedSlots,weaponCd,weaponCrit,staffSpecialization,deaths,...green}=state;
 return {v:2,activeRegion:'green',hero:{hp,stats,xp,gold,ore,wood,crystals,souls,shards,pots,weaponLevels,gear,abilityUnlocked,abilityCd,returnCd,dodgeCd,owned,slots,unlockedSlots,weaponCd,...(weaponCrit===undefined?{}:{weaponCrit}),...(staffSpecialization===undefined?{}:{staffSpecialization}),deaths},regions:{green}};
}
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const hasKeys=(obj:Record<string,unknown>,keys:readonly string[])=>Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));

/** Only the earned weapon phase may be absent in legacy heroes. Extra keys remain invalid. */
export function flWorldHeroKeysValid(obj:Record<string,unknown>,keys:readonly string[]){
 return hasKeys(obj,keys.filter(k=>k!=='weaponCrit'&&k!=='staffSpecialization'||Object.hasOwn(obj,k)));
}
/** Verify current Green-only envelope. Do not accept an unimplemented region or future hero upgrades yet. */
export function flReadGreenWorldSave(raw:string|null):FlWorldGreenSave|null{
 return readGreenEnvelope(raw);
}
export function flReadGreenWorldSaveForWorld(raw:string|null,milestones:FlHeroMilestones):FlWorldGreenSave|null{
 return readGreenEnvelope(raw,milestones);
}
function readGreenEnvelope(raw:string|null,milestones?:FlHeroMilestones):FlWorldGreenSave|null{
 if(!raw||raw.length>151000)return null;
 try{
  const world:unknown=JSON.parse(raw);
  if(!record(world)||!hasKeys(world,['v','activeRegion','hero','regions'])||world.v!==2||world.activeRegion!=='green'||!record(world.hero)||!flWorldHeroKeysValid(world.hero,FL_WORLD_HERO_KEYS)||!record(world.regions)||!hasKeys(world.regions,['green'])||!record(world.regions.green))return null;
  const zone=world.regions.green;
  if(Object.hasOwn(zone,'v')||FL_WORLD_HERO_KEYS.some(key=>Object.hasOwn(zone,key)))return null;
  const joined=JSON.stringify({v:1,...zone,...world.hero});
  return milestones?flMigrateGreenForWorld(joined,milestones):flMigrateGreenSave(joined);
 }catch{return null;}
}

export function flRestoreGreenState(world:FlWorldGreenSave):FlState|null{
 // The current v1 adapter cannot validate future hero stats (lifesteal, >2 slots).
 // When those features are unlocked in later regions, the region-local validator
 // must be separated from the shared hero validator before reusing this adapter.
 return readForgottenLands(JSON.stringify({v:1,...world.regions.green,...world.hero}));
}

export function flRestoreGreenStateForWorld(world:FlWorldGreenSave,milestones:FlHeroMilestones):FlState|null{
 return readForgottenGreenForWorld(JSON.stringify({v:1,...world.regions.green,...world.hero}),milestones);
}

export function flCanLeaveGreen(s:FlState):'ready'|'unfinished'|'raid'|'bastion'{
 if(s.quest!==6||!s.completed||s.defense!==3||s.kills.king<1)return 'unfinished';
 if(s.raidActive)return 'raid';
 if(flDistance(s.hero,FL_HOME)>1)return 'bastion';
 return 'ready';
}

/** No route may transition until its destination config and adapter have been implemented.
 * This helper cannot create a region or mutate an active game. */
export function flGreenRouteStatus(s:FlState,destination:FlWorldRegionId):'same'|'locked'|'unfinished'|'raid'|'bastion'|'ready'{
 if(destination==='green')return 'same';
 const def=FL_REGIONS.find(r=>r.id===destination);
 if(!def?.ready||destination!=='deadforest')return 'locked';
 return flCanLeaveGreen(s);
}

export function flSerializeGreenWorldSave(s:FlState):string|null{
 const migrated=flMigrateGreenSave(serializeForgottenLands(s));
 return migrated?JSON.stringify(migrated):null;
}
