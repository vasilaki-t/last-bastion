import {expect,it} from 'vitest';
import {newForgottenLands,serializeForgottenLands,FORGOTTEN_SAVE_KEY} from '../src/forgottenLands';
import {flMigrateWorld,flReadWorld} from '../src/forgottenWorldTransition';
import {flReadCrystalWorld,flPrepareCrystalWorldCandidate} from '../src/forgottenCrystalWorld';
import {flOpenCrystalStorage} from '../src/forgottenCrystalStorage';
import {flReadMarshWorld,flPrepareMarshWorldCandidate,flRestoreMarshWorldGreen} from '../src/forgottenMarshWorld';
import {flOpenMarshStorage,flCommitMarshStorage,flMarshGreenTravelSession} from '../src/forgottenMarshStorage';
import {flCreateDeadForest,flReadDeadForest,dfId,FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {flPetUnlock} from '../src/forgottenPetEquipment';
import {CRYSTAL_MINES_MAP as map} from '../src/forgottenCrystalMinesMap';
import {flCreateCrystalMines,flReadCrystalMines,flCmInteractResource,cmId,FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {CURSED_MARSH_MAP as marshMap,type CursedMarshObjectId} from '../src/forgottenCursedMarshMap';
import {flCreateCursedMarsh,flReadCursedMarsh,flMarshInteractResource,FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY} from '../src/forgottenWorldStorage';
const df={...FL_DF_COMBAT_ADAPTER,ready:true},cm={...FL_CM_COMBAT_ADAPTER,ready:true},marsh={...FL_MARSH_COMBAT_ADAPTER,ready:true};
function setup(){
 const g=newForgottenLands();Object.assign(g,{quest:6,completed:true,defense:3,unlockedSlots:2});g.kills.king=1;
 const raw=serializeForgottenLands(g),w=flMigrateWorld<ReturnType<typeof flCreateDeadForest>>(raw)!;
 const enter=flPrepareCrystalWorldCandidate(w,w.revision,{region:'green',state:g},df,cm,'deadforest');if(!enter.ok)throw Error(enter.reason);
 const d=flCreateDeadForest();d.stage=5;d.completed=true;d.claimed=['camp','rescue','shrine','cryptGate','secretChest','ruin','relic','bossGate'].map(dfId);
 for(const k of ['cryptWarden','groveGuardian','ancientEnt'] as const){d.kills[k]=1;d.mobs.find(m=>m.kind===k)!.hp=0;}
 expect(flReadDeadForest(d)).not.toBeNull();
 const h={...enter.world.hero,pet:flPetUnlock(true,null)};
 const enterMine=flPrepareCrystalWorldCandidate(enter.world,enter.world.revision,{region:'deadforest',local:d,hero:h},df,cm,'crystal');if(!enterMine.ok)throw Error(enterMine.reason);
 const s=flCreateCrystalMines();s.stage=4;s.claimed=['collapsedShaft','minerRescue','westVein','eastVein','relay','crystalRelic','bossGate'].map(cmId);
 for(const k of ['ore1','ore2','ore3'])s.nodes[cmId(k)]=90;
 for(const k of ['titanGuardian','stoneTitan'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...map.objects.find(o=>o.id==='crystal:keeper')!.p};expect(flReadCrystalMines(s)).not.toBeNull();
 const before=flPrepareCrystalWorldCandidate(enterMine.world,enterMine.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!before.ok)throw Error(before.reason);
 expect(flCmInteractResource(s,h,'crystal:keeper')).toBe(true);s.hero={...map.home};
 const complete=flPrepareCrystalWorldCandidate(before.world,before.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!complete.ok)throw Error(complete.reason);
 return {g,raw,before:before.world,world:complete.world};
}
function finalMarsh(){
 const s=flCreateCursedMarsh();s.stage=4;s.claimed=['village','lostScout','herbalist','herb','witchShrine','ward1','ward2','ward3','graveyard','swampRelic','bossGate'].map(k=>('marsh:'+k) as CursedMarshObjectId);
 for(const k of ['graveGuardian','necromancer'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...marshMap.objects.find(o=>o.id==='marsh:keeper')!.p};expect(flReadCursedMarsh(s)).not.toBeNull();return s;
}
import {flReadWinterWorld,flPrepareWinterWorldCandidate,flRestoreWinterWorldGreen} from '../src/forgottenWinterWorld';
import {flOpenWinterStorage,flCommitWinterStorage,flWinterGreenTravelSession} from '../src/forgottenWinterStorage';
import {FROST_MOUNTAINS_MAP as frostMap,type FrostMountainsObjectId} from '../src/forgottenFrostMountainsMap';
import {flCreateFrostMountains,flReadFrostMountains,flFrostInteractResource,flFrostEquip,FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
const winter={...FL_FROST_COMBAT_ADAPTER,ready:true};
function swampCompleted(){
 const {world,raw}=setup();const enter=flPrepareMarshWorldCandidate(world,world.revision,{region:'crystal',local:world.regions.crystal!,hero:world.hero},df,cm,marsh,'marsh');if(!enter.ok)throw Error(enter.reason);
 const s=finalMarsh(),h=structuredClone(enter.world.hero);s.hero={...marshMap.home};
 const dead=flPrepareMarshWorldCandidate(enter.world,enter.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh);if(!dead.ok)throw Error(dead.reason);
 s.hero={...marshMap.objects.find(o=>o.id==='marsh:keeper')!.p};expect(flMarshInteractResource(s,h,'marsh:keeper')).toBe(true);s.hero={...marshMap.home};
 const final=flPrepareMarshWorldCandidate(dead.world,dead.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh);if(!final.ok)throw Error(final.reason);
 return {raw,before:dead.world,world:final.world};
}
// Structural fixture of actual region reader and story proof. This is not a natural combat simulation.
function deadDragon(){
 const s=flCreateFrostMountains();s.stage=4;s.claimed=['valleyCamp','supplyToken','mountainScout','climber','iceSeal','summitKeeper','bossGate'].map(k=>('frost:'+k) as FrostMountainsObjectId);
 for(const k of ['summitGuardian','frostDragon'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...frostMap.objects.find(o=>o.id==='frost:keeper')!.p};expect(flReadFrostMountains(s)).not.toBeNull();return s;
}
it('only canonical Marsh final opens Winter; expansion protects both keys and retries exact quota lease',()=>{
 const {raw,before,world}=swampCompleted();
 expect(FL_FROST_COMBAT_ADAPTER.ready).toBe(false);expect(frostMap.ready).toBe(false);
 expect(flReadWinterWorld(JSON.stringify(world),df,cm,marsh,winter)).toEqual(world);
 expect(flPrepareWinterWorldCandidate(before,before.revision,{region:'marsh',local:before.regions.marsh!,hero:before.hero},df,cm,marsh,winter,'winter')).toEqual({ok:false,reason:'unfinished'});
 const data=new Map([[FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(world)],[FL_WORLD_BACKUP_KEY,JSON.stringify(before)],[FORGOTTEN_SAVE_KEY,raw],[FL_LEGACY_BACKUP_KEY,raw]]);
 let deny=false;const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{if(deny&&k===FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');data.set(k,v);}};
 const opened=flOpenWinterStorage(store,df,cm,marsh,winter);if(!opened.ok)throw Error(opened.reason);
 const cap={region:'marsh' as const,local:world.regions.marsh!,hero:world.hero};
 expect(flCommitWinterStorage(store,opened.session,world.revision,cap,df,cm,marsh,FL_FROST_COMBAT_ADAPTER,'winter')).toMatchObject({ok:false,candidateReason:'locked'});
 deny=true;const fail=flCommitWinterStorage(store,opened.session,world.revision,cap,df,cm,marsh,winter,'winter');if(fail.ok||!fail.retrySession)throw Error('retry required');
 expect(data.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(opened.session.primaryRaw);
 expect(flReadMarshWorld(data.get(FL_WORLD_BACKUP_KEY)!,df,cm,marsh)).toBeNull();
 expect(fail.retrySession.world).toEqual(world);expect(flWinterGreenTravelSession(store,df,cm,marsh,winter,fail.retrySession,null)).toBe(fail.retrySession);
 deny=false;const entry=flCommitWinterStorage(store,fail.retrySession,world.revision,cap,df,cm,marsh,winter,'winter');if(!entry.ok)throw Error(entry.reason);
 expect(entry.session.primaryRaw).toBe(entry.session.backupRaw);
 expect(flReadMarshWorld(entry.session.primaryRaw,df,cm,marsh)).toBeNull();
 expect(flReadMarshWorld(entry.session.backupRaw!,df,cm,marsh)).toBeNull();
 expect(flReadCrystalWorld(entry.session.backupRaw!,df,cm)).toBeNull();expect(flReadWorld(entry.session.backupRaw!,df)).toBeNull();
 expect(data.get(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(data.get(FL_LEGACY_BACKUP_KEY)).toBe(raw);
 expect(flCommitWinterStorage(store,opened.session,world.revision,cap,df,cm,marsh,winter,'winter')).toEqual({ok:false,reason:'conflict'});
});
it('actual final keeper grants fourth slot only, both old and new readers reject forged proof, all regions frozen on return',()=>{
 const {world}=swampCompleted();
 const entry=flPrepareWinterWorldCandidate(world,world.revision,{region:'marsh',local:world.regions.marsh!,hero:world.hero},df,cm,marsh,winter,'winter');if(!entry.ok)throw Error(entry.reason);
 const s=deadDragon(),h=structuredClone(entry.world.hero);expect(h.unlockedSlots).toBe(3);expect(h.stats.lifesteal).toBe(1);h.owned.push('axe','hammer','staff');expect(flFrostEquip(h,1,'axe')).toBe(true);expect(flFrostEquip(h,2,'hammer')).toBe(true);expect(flFrostEquip(h,3,'staff')).toBe(false);
 const dead=flPrepareWinterWorldCandidate(entry.world,entry.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter);if(!dead.ok)throw Error(dead.reason);
 const forged={...h,unlockedSlots:4};expect(flPrepareWinterWorldCandidate(dead.world,dead.world.revision,{region:'winter',local:s,hero:forged},df,cm,marsh,winter)).toEqual({ok:false,reason:'invalid'});
 expect(flFrostInteractResource(s,h,'frost:keeper',false)).toBe(false);expect(flFrostInteractResource(s,h,'frost:keeper',true)).toBe(true);expect(h.unlockedSlots).toBe(4);expect(flFrostEquip(h,3,'staff')).toBe(true);expect(flFrostEquip(h,4,'sword')).toBe(false);
 expect(flFrostInteractResource(s,h,'frost:keeper',true)).toBe(false);s.hero={...frostMap.home};
 const final=flPrepareWinterWorldCandidate(dead.world,dead.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter);if(!final.ok)throw Error(final.reason);
 for(const badSlot of [3,5])expect(flReadWinterWorld(JSON.stringify({...final.world,hero:{...h,unlockedSlots:badSlot}}),df,cm,marsh,winter)).toBeNull();
 const bad=structuredClone(final.world);bad.hero.stats.lifesteal=11;expect(flReadWinterWorld(JSON.stringify(bad),df,cm,marsh,winter)).toBeNull();bad.hero.stats.lifesteal=0;expect(flReadWinterWorld(JSON.stringify(bad),df,cm,marsh,winter)).toBeNull();
 expect(flPrepareWinterWorldCandidate(final.world,final.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter,'crystal')).toEqual({ok:false,reason:'route'});
 const back=flPrepareWinterWorldCandidate(final.world,final.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter,'marsh');if(!back.ok)throw Error(back.reason);
 const crystal=flPrepareWinterWorldCandidate(back.world,back.world.revision,{region:'marsh',local:back.world.regions.marsh!,hero:h},df,cm,marsh,winter,'crystal');if(!crystal.ok)throw Error(crystal.reason);
 const forest=flPrepareWinterWorldCandidate(crystal.world,crystal.world.revision,{region:'crystal',local:crystal.world.regions.crystal!,hero:h},df,cm,marsh,winter,'deadforest');if(!forest.ok)throw Error(forest.reason);
 const green=flPrepareWinterWorldCandidate(forest.world,forest.world.revision,{region:'deadforest',local:forest.world.regions.deadforest!,hero:h},df,cm,marsh,winter,'green');if(!green.ok)throw Error(green.reason);
 const g=flRestoreWinterWorldGreen(green.world,df,cm,marsh,winter)!;expect(g.unlockedSlots).toBe(4);expect(g.slots).toEqual(['sword','axe','hammer','staff',null]);expect(g.stats.lifesteal).toBe(1);expect(green.world.hero.pet).toEqual(h.pet);
 for(const k of ['green','deadforest','crystal','marsh'] as const)expect(green.world.regions[k]).toEqual(world.regions[k]);expect(green.world.regions.winter).toEqual(s);
});
