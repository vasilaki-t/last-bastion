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
import {flReadFireWorld,flPrepareFireWorldCandidate,flRestoreFireWorldGreen} from '../src/forgottenFireWorld';
import {flOpenFireStorage,flCommitFireStorage,flFireGreenTravelSession} from '../src/forgottenFireStorage';
import {FIRE_LANDS_MAP as fireMap,type FireLandsObjectId} from '../src/forgottenFireLandsMap';
import {flCreateFireLands,flReadFireLands,flFireInteractResource,flFireEquip,flFireBuy,FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {flEffective,flBuy} from '../src/forgottenLands';
import {flClaimEmberMantle,flLegendaryGearValid,flLegendaryGearBonus} from '../src/forgottenLegendaryGear';
const fire={...FL_FIRE_COMBAT_ADAPTER,ready:true};
function dragonCompleted(){
 const {world,raw}=swampCompleted();const entered=flPrepareWinterWorldCandidate(world,world.revision,{region:'marsh',local:world.regions.marsh!,hero:world.hero},df,cm,marsh,winter,'winter');if(!entered.ok)throw Error(entered.reason);
 const s=deadDragon(),h=structuredClone(entered.world.hero);s.hero={...frostMap.home};
 const dead=flPrepareWinterWorldCandidate(entered.world,entered.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter);if(!dead.ok)throw Error(dead.reason);
 s.hero={...frostMap.objects.find(o=>o.id==='frost:keeper')!.p};expect(flFrostInteractResource(s,h,'frost:keeper',true)).toBe(true);s.hero={...frostMap.home};
 h.owned.push('axe','hammer','staff');expect(flFrostEquip(h,1,'axe')).toBe(true);expect(flFrostEquip(h,2,'hammer')).toBe(true);expect(flFrostEquip(h,3,'staff')).toBe(true);
 const final=flPrepareWinterWorldCandidate(dead.world,dead.world.revision,{region:'winter',local:s,hero:h},df,cm,marsh,winter);if(!final.ok)throw Error(final.reason);return {raw,before:dead.world,world:final.world};
}
// Structural fixture: real Fire reader and mandatory claim proof; no claim of natural combat.
function deadDemon(){
 const s=flCreateFireLands();s.stage=4;s.claimed=['ashCamp','lostSmith','magmaCrossing','ember1','ember2','ember3','infernalForge','forgeSeal','summitGate','bossGate'].map(k=>('fire:'+k) as FireLandsObjectId);
 for(const k of ['forgeGuardian','demonLord'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...fireMap.objects.find(o=>o.id==='fire:keeper')!.p};expect(flReadFireLands(s)).not.toBeNull();return s;
}
it('retains exact legacy five-region decoder, gates only final dragon, quota lease and both-key reader fence',()=>{
 const {raw,before,world}=dragonCompleted();
 expect(FL_FIRE_COMBAT_ADAPTER.ready).toBe(false);expect(fireMap.ready).toBe(false);
 expect(flReadFireWorld(JSON.stringify(world),df,cm,marsh,winter,fire)).toEqual(world);
 expect(flPrepareFireWorldCandidate(before,before.revision,{region:'winter',local:before.regions.winter!,hero:before.hero},df,cm,marsh,winter,fire,'fire')).toEqual({ok:false,reason:'unfinished'});
 const data=new Map([[FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(world)],[FL_WORLD_BACKUP_KEY,JSON.stringify(before)],[FORGOTTEN_SAVE_KEY,raw],[FL_LEGACY_BACKUP_KEY,raw]]);
 let deny=false;const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{if(deny&&k===FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');data.set(k,v);}};
 const opened=flOpenFireStorage(store,df,cm,marsh,winter,fire);if(!opened.ok)throw Error(opened.reason);
 const cap={region:'winter' as const,local:world.regions.winter!,hero:world.hero};
 expect(flCommitFireStorage(store,opened.session,world.revision,cap,df,cm,marsh,winter,FL_FIRE_COMBAT_ADAPTER,'fire')).toMatchObject({ok:false,candidateReason:'locked'});
 deny=true;const fail=flCommitFireStorage(store,opened.session,world.revision,cap,df,cm,marsh,winter,fire,'fire');if(fail.ok||!fail.retrySession)throw Error('retry required');
 expect(data.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(opened.session.primaryRaw);
 expect(flReadWinterWorld(data.get(FL_WORLD_BACKUP_KEY)!,df,cm,marsh,winter)).toBeNull();
 expect(fail.retrySession.world).toEqual(world);expect(flFireGreenTravelSession(store,df,cm,marsh,winter,fire,fail.retrySession,null)).toBe(fail.retrySession);
 deny=false;const entry=flCommitFireStorage(store,fail.retrySession,world.revision,cap,df,cm,marsh,winter,fire,'fire');if(!entry.ok)throw Error(entry.reason);
 expect(entry.session.primaryRaw).toBe(entry.session.backupRaw);
 expect(flReadWinterWorld(entry.session.primaryRaw,df,cm,marsh,winter)).toBeNull();expect(flReadWinterWorld(entry.session.backupRaw!,df,cm,marsh,winter)).toBeNull();
 expect(data.get(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(data.get(FL_LEGACY_BACKUP_KEY)).toBe(raw);
 expect(flCommitFireStorage(store,opened.session,world.revision,cap,df,cm,marsh,winter,fire,'fire')).toEqual({ok:false,reason:'conflict'});
});
it('real final keeper uniquely grants mantle only, exact stats after all six region returns, no fifth weapon',()=>{
 const {world}=dragonCompleted();const entry=flPrepareFireWorldCandidate(world,world.revision,{region:'winter',local:world.regions.winter!,hero:world.hero},df,cm,marsh,winter,fire,'fire');if(!entry.ok)throw Error(entry.reason);
 const s=deadDemon(),h=structuredClone(entry.world.hero);h.gear.push('vest','boots','ring');expect(h.unlockedSlots).toBe(4);
 const dead=flPrepareFireWorldCandidate(entry.world,entry.world.revision,{region:'fire',local:s,hero:h},df,cm,marsh,winter,fire);if(!dead.ok)throw Error(dead.reason);
 const forged=structuredClone(h);forged.gear.push('emberMantle');
 expect(flPrepareFireWorldCandidate(dead.world,dead.world.revision,{region:'fire',local:s,hero:forged},df,cm,marsh,winter,fire)).toEqual({ok:false,reason:'invalid'});
 expect(flReadWinterWorld(JSON.stringify({...world,hero:forged}),df,cm,marsh,winter)).toBeNull();
 expect(flClaimEmberMantle(h.gear,false)).toBe(false);
 const shop={...s,hero:{...fireMap.objects.find(o=>o.id==='fire:merchant')!.p}},gold=h.gold;expect(flFireBuy(shop,h,'emberMantle')).toBe(false);expect(h.gold).toBe(gold);
 const armor=flEffective(h,'armor'),regen=flEffective(h,'regen'),beforeGold=h.gold;
 expect(flFireInteractResource(s,h,'fire:keeper',false)).toBe(false);expect(flFireInteractResource(s,h,'fire:keeper',true)).toBe(true);
 expect(h.gear).toEqual(['vest','boots','ring','emberMantle']);expect(h.gold).toBe(beforeGold+220);expect(h.unlockedSlots).toBe(4);
 expect(flEffective(h,'armor')).toBe(armor+3);expect(flEffective(h,'regen')).toBe(regen+2);expect(flLegendaryGearBonus(h.gear,'health')).toBe(0);
 expect(flFireEquip(h,4,'sword')).toBe(false);expect(flFireInteractResource(s,h,'fire:keeper',true)).toBe(false);expect(flClaimEmberMantle(h.gear,true)).toBe(false);expect(h.gold).toBe(beforeGold+220);
 s.hero={...fireMap.home};const final=flPrepareFireWorldCandidate(dead.world,dead.world.revision,{region:'fire',local:s,hero:h},df,cm,marsh,winter,fire);if(!final.ok)throw Error(final.reason);
 const bad=structuredClone(final.world);bad.hero.gear.pop();expect(flReadFireWorld(JSON.stringify(bad),df,cm,marsh,winter,fire)).toBeNull();bad.hero.gear.push('emberMantle','emberMantle');expect(flReadFireWorld(JSON.stringify(bad),df,cm,marsh,winter,fire)).toBeNull();
 expect(flReadFireWorld(JSON.stringify({...final.world,hero:{...h,unlockedSlots:5}}),df,cm,marsh,winter,fire)).toBeNull();
 const force=flPrepareFireWorldCandidate(final.world,final.world.revision,{region:'fire',local:s,hero:h},df,cm,marsh,winter,fire,'marsh');expect(force).toEqual({ok:false,reason:'route'});
 const winterBack=flPrepareFireWorldCandidate(final.world,final.world.revision,{region:'fire',local:s,hero:h},df,cm,marsh,winter,fire,'winter');if(!winterBack.ok)throw Error(winterBack.reason);
 const swamp=flPrepareFireWorldCandidate(winterBack.world,winterBack.world.revision,{region:'winter',local:winterBack.world.regions.winter!,hero:h},df,cm,marsh,winter,fire,'marsh');if(!swamp.ok)throw Error(swamp.reason);
 const mine=flPrepareFireWorldCandidate(swamp.world,swamp.world.revision,{region:'marsh',local:swamp.world.regions.marsh!,hero:h},df,cm,marsh,winter,fire,'crystal');if(!mine.ok)throw Error(mine.reason);
 const forest=flPrepareFireWorldCandidate(mine.world,mine.world.revision,{region:'crystal',local:mine.world.regions.crystal!,hero:h},df,cm,marsh,winter,fire,'deadforest');if(!forest.ok)throw Error(forest.reason);
 const green=flPrepareFireWorldCandidate(forest.world,forest.world.revision,{region:'deadforest',local:forest.world.regions.deadforest!,hero:h},df,cm,marsh,winter,fire,'green');if(!green.ok)throw Error(green.reason);
 for(const w of [final.world,winterBack.world,swamp.world,mine.world,forest.world,green.world]){expect(flEffective(w.hero,'armor')).toBe(armor+3);expect(flEffective(w.hero,'regen')).toBe(regen+2);expect(w.hero.slots).toEqual(['sword','axe','hammer','staff',null]);}
 const g=flRestoreFireWorldGreen(green.world,df,cm,marsh,winter,fire)!;expect(flEffective(g,'armor')).toBe(armor+3);expect(flEffective(g,'regen')).toBe(regen+2);
 expect(flBuy(g,'emberMantle')).toBe(false);expect(g.gear).toEqual(h.gear);
 for(const k of ['green','deadforest','crystal','marsh','winter'] as const)expect(green.world.regions[k]).toEqual(world.regions[k]);expect(green.world.regions.fire).toEqual(s);
});
it('strict standalone gear policy rejects unknown and duplicate; only earned item adds real armor/regen',()=>{
 expect(flLegendaryGearValid(['emberMantle'],false)).toBe(false);expect(flLegendaryGearValid([],true)).toBe(false);expect(flLegendaryGearValid(['emberMantle','emberMantle'],true)).toBe(false);
 expect(flLegendaryGearValid(['fake'],false)).toBe(false);expect(flLegendaryGearValid(['vest','boots','ring','emberMantle'],true)).toBe(true);
});
