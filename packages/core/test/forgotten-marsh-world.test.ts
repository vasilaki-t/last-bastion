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
it('prior readers, true Titan final, quota retry and both-key expansion',()=>{
 const {raw,before,world}=setup();
 expect(flReadMarshWorld(JSON.stringify(world),df,cm,marsh)).toEqual(world);
 expect(flPrepareMarshWorldCandidate(before,before.revision,{region:'crystal',local:{...before.regions.crystal!,hero:{...map.home}},hero:before.hero},df,cm,marsh,'marsh')).toEqual({ok:false,reason:'unfinished'});
 const data=new Map([[FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(world)],[FL_WORLD_BACKUP_KEY,JSON.stringify(before)],[FORGOTTEN_SAVE_KEY,raw],[FL_LEGACY_BACKUP_KEY,raw]]);
 let deny=false;const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{if(deny&&k===FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');data.set(k,v);}};
 const open=flOpenMarshStorage(store,df,cm,marsh);if(!open.ok)throw Error(open.reason);
 const cap={region:'crystal' as const,local:world.regions.crystal!,hero:world.hero};
 expect(flCommitMarshStorage(store,open.session,world.revision,cap,df,cm,{...marsh,ready:false},'marsh')).toMatchObject({ok:false,candidateReason:'locked'});
 deny=true;const fail=flCommitMarshStorage(store,open.session,world.revision,cap,df,cm,marsh,'marsh');if(fail.ok||!fail.retrySession)throw Error('missing retry');
 expect(data.get(FORGOTTEN_WORLD_SAVE_KEY)).toEqual(open.session.primaryRaw);
 expect(flReadCrystalWorld(data.get(FL_WORLD_BACKUP_KEY)!,df,cm)).toBeNull();
 expect(fail.retrySession.world).toEqual(world);
 expect(flMarshGreenTravelSession(store,df,cm,marsh,fail.retrySession,null)).toBe(fail.retrySession);
 deny=false;const entry=flCommitMarshStorage(store,fail.retrySession,world.revision,cap,df,cm,marsh,'marsh');if(!entry.ok)throw Error(entry.reason);
 expect(entry.session.primaryRaw).toEqual(entry.session.backupRaw);
 expect(flReadCrystalWorld(entry.session.primaryRaw,df,cm)).toBeNull();expect(flReadWorld(entry.session.backupRaw!,df)).toBeNull();
 expect(flOpenCrystalStorage(store,df,cm)).toEqual({ok:false,reason:'invalid'});
 expect(data.get(FORGOTTEN_SAVE_KEY)).toEqual(raw);expect(data.get(FL_LEGACY_BACKUP_KEY)).toEqual(raw);
 expect(flCommitMarshStorage(store,open.session,world.revision,cap,df,cm,marsh,'marsh')).toEqual({ok:false,reason:'conflict'});
});
it('kill alone not lifesteal, real final grants 1, returning through all 4 retains exact locals and shared stats',()=>{
 const {world}=setup();const entry=flPrepareMarshWorldCandidate(world,world.revision,{region:'crystal',local:world.regions.crystal!,hero:world.hero},df,cm,marsh,'marsh');if(!entry.ok)throw Error(entry.reason);
 const s=finalMarsh(),h=structuredClone(entry.world.hero);const dead=flPrepareMarshWorldCandidate(entry.world,entry.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh);if(!dead.ok)throw Error(dead.reason);
 const forged=structuredClone(h);forged.stats.lifesteal=1;
 expect(flPrepareMarshWorldCandidate(dead.world,dead.world.revision,{region:'marsh',local:s,hero:forged},df,cm,marsh)).toEqual({ok:false,reason:'invalid'});
 expect(flReadMarshWorld(JSON.stringify({...dead.world,hero:forged}),df,cm,marsh)).toBeNull();
 expect(flMarshInteractResource(s,h,'marsh:keeper')).toBe(true);expect(h.stats.lifesteal).toBe(1);
 expect(flMarshInteractResource(s,h,'marsh:keeper')).toBe(false);s.hero={...marshMap.home};
 const final=flPrepareMarshWorldCandidate(dead.world,dead.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh);if(!final.ok)throw Error(final.reason);
 const bad=structuredClone(final.world);bad.hero.stats.lifesteal=0;expect(flReadMarshWorld(JSON.stringify(bad),df,cm,marsh)).toBeNull();bad.hero.stats.lifesteal=11;expect(flReadMarshWorld(JSON.stringify(bad),df,cm,marsh)).toBeNull();bad.hero.stats.lifesteal=10;expect(flReadMarshWorld(JSON.stringify(bad),df,cm,marsh)).not.toBeNull();
 expect(flPrepareMarshWorldCandidate(final.world,final.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh,'green')).toEqual({ok:false,reason:'route'});
 const back=flPrepareMarshWorldCandidate(final.world,final.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh,'crystal');if(!back.ok)throw Error(back.reason);
 const forest=flPrepareMarshWorldCandidate(back.world,back.world.revision,{region:'crystal',local:back.world.regions.crystal!,hero:h},df,cm,marsh,'deadforest');if(!forest.ok)throw Error(forest.reason);
 const green=flPrepareMarshWorldCandidate(forest.world,forest.world.revision,{region:'deadforest',local:forest.world.regions.deadforest!,hero:h},df,cm,marsh,'green');if(!green.ok)throw Error(green.reason);
 const restored=flRestoreMarshWorldGreen(green.world,df,cm,marsh)!;expect(restored.stats.lifesteal).toBe(1);expect(restored.unlockedSlots).toBe(3);
 const again=flPrepareMarshWorldCandidate(green.world,green.world.revision,{region:'green',state:restored},df,cm,marsh,'deadforest');if(!again.ok)throw Error(again.reason);
 expect(again.world.regions.marsh).toEqual(s);expect(again.world.hero.stats.lifesteal).toBe(1);
});
it('no malformed four-region fallback and no stale/rollback/forged milestone',()=>{
 const {world,raw}=setup();
 expect(flReadMarshWorld(JSON.stringify({...world,hero:{...world.hero,stats:{...world.hero.stats,lifesteal:1}}}),df,cm,marsh)).toBeNull();
 const cap={region:'crystal' as const,local:world.regions.crystal!,hero:world.hero};
 const arrived=flPrepareMarshWorldCandidate(world,world.revision,cap,df,cm,marsh,'marsh');if(!arrived.ok)throw Error(arrived.reason);
 const local=arrived.world.regions.marsh!;
 const bad=structuredClone(arrived.world) as Record<string,any>;
 delete bad.regions.crystal;expect(flReadMarshWorld(JSON.stringify(bad),df,cm,marsh)).toBeNull();
 const foreign=structuredClone(arrived.world) as Record<string,any>;
 foreign.regions.marsh.gold=999;expect(flReadMarshWorld(JSON.stringify(foreign),df,cm,marsh)).toBeNull();
 expect(flReadMarshWorld(JSON.stringify(arrived.world),df,cm,{...marsh,ready:false})).toBeNull();
 const s=finalMarsh(),h=structuredClone(arrived.world.hero);expect(flMarshInteractResource(s,h,'marsh:keeper')).toBe(true);
 const final=flPrepareMarshWorldCandidate(arrived.world,arrived.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh);if(!final.ok)throw Error(final.reason);
 expect(flPrepareMarshWorldCandidate(final.world,final.world.revision,{region:'marsh',local,hero:final.world.hero},df,cm,marsh)).toEqual({ok:false,reason:'invalid'});
 expect(flPrepareMarshWorldCandidate(final.world,arrived.world.revision,{region:'marsh',local:s,hero:h},df,cm,marsh)).toEqual({ok:false,reason:'stale'});
 const bytes=new Map([[FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(bad)],[FL_WORLD_BACKUP_KEY,JSON.stringify(foreign)],[FORGOTTEN_SAVE_KEY,raw]]);
 const store={getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>{bytes.set(k,v);}};
 expect(flOpenMarshStorage(store,df,cm,marsh)).toEqual({ok:false,reason:'invalid'});
});
import {FL_MARSH_LANDMARKS,flMarshFourCrossings} from '../src/forgottenCursedMarshLandmarks';
import {flMarshPath,flMarshMove} from '../src/forgottenCursedMarshCombat';
it('legacy #200 world migrates local absent chronicle only, saves all 8, Crystal return/revisit preserves discoveries and hero',()=>{
 const {world}=setup();const enter=flPrepareMarshWorldCandidate(world,world.revision,{region:'crystal',local:world.regions.crystal!,hero:world.hero},df,cm,marsh,'marsh');if(!enter.ok)throw Error(enter.reason);
 const old=structuredClone(enter.world),{landmarks,...preChronicle}=old.regions.marsh!;
 const legacy=flReadMarshWorld(JSON.stringify({...old,regions:{...old.regions,marsh:preChronicle}}),df,cm,marsh)!;
 expect(legacy.regions.marsh!.landmarks).toEqual([]);expect(legacy.hero).toEqual(old.hero);
 const s=structuredClone(legacy.regions.marsh!);
 for(const l of FL_MARSH_LANDMARKS)for(const p of flMarshPath(s,l.p))expect(flMarshMove(s,p)).toBe(true);
 expect(flMarshFourCrossings(s.landmarks)).toBe(true);expect(s.landmarks).toHaveLength(8);expect(s.claimed).toEqual([]);
 for(const p of flMarshPath(s,marshMap.home))expect(flMarshMove(s,p)).toBe(true);
 const leave=flPrepareMarshWorldCandidate(legacy,legacy.revision,{region:'marsh',local:s,hero:legacy.hero},df,cm,marsh,'crystal');if(!leave.ok)throw Error(leave.reason);
 expect(leave.world.hero).toEqual(legacy.hero);expect(leave.world.regions.crystal).toEqual(legacy.regions.crystal);
 const reload=flReadMarshWorld(JSON.stringify(leave.world),df,cm,marsh)!;
 const again=flPrepareMarshWorldCandidate(reload,reload.revision,{region:'crystal',local:reload.regions.crystal!,hero:reload.hero},df,cm,marsh,'marsh');if(!again.ok)throw Error(again.reason);
 expect(again.world.regions.marsh!.landmarks).toEqual(s.landmarks);expect(again.world.hero).toEqual(legacy.hero);
 expect(flPrepareMarshWorldCandidate(again.world,again.world.revision,{region:'marsh',local:{...s,landmarks:[]},hero:again.world.hero},df,cm,marsh)).toEqual({ok:false,reason:'invalid'});
});
