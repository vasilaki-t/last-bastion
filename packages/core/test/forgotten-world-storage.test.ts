import {expect,it} from 'vitest';
import {FL_HOME,FL_OBJECTS,FL_REGIONS,FL_WEAPONS,FL_MOBS,FL_STATS,flAbility,flBuy,flCombatReach,flDistance,flEquip,flFortify,flInteract,flLevel,flMaxHp,flMove,flDash,flPath,flPotion,flQuestReady,flSpendSoul,flStartRaid,flStep,flTerrain,flUpgradeWeapon,flWalkable,newForgottenLands,readForgottenLands,serializeForgottenLands,type FlState,type FlPoint,type FlObjectId} from '../src/forgottenLands';
const walk=(s:FlState,to:FlPoint,range=1)=>{
 for(let n=0;n<180&&flDistance(s.hero,to)>range;n++){const step=flPath(s,s.hero,to,range)[0];expect(step).toBeDefined();expect(flMove(s,step)).toBe(true);flStep(s);}
 expect(flDistance(s.hero,to)).toBeLessThanOrEqual(range);
};
const interact=(s:FlState,id:FlObjectId)=>{const o=FL_OBJECTS.find(x=>x.id===id)!;walk(s,o.p);expect(flInteract(s,id)).toBe(true);};
function fight(s:FlState,id:string){
 const m=s.mobs.find(x=>x.id===id)!;for(let n=0;n<200&&m.hp>0;n++){
  if(s.hp<flMaxHp(s)*.45)flPotion(s);
  const range=Math.max(...s.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range));
  if(!flCombatReach(s,s.hero,m.p,range)){const p=flPath(s,s.hero,m.p,range,true)[0];if(p)flMove(s,p);}
  flStep(s,id);
 }expect(m.hp).toBe(0);
}
import {flMigrateGreenSave} from '../src/forgottenWorldSave';
import {flCreateDeadForest,flDfAvailable,flDfPath,flDfMove,flDfStep,flDfPotion,flDfDash,flDfInteractResource,flReadDeadForest,flDfGrid,DF_MOBS,FL_DF_COMBAT_ADAPTER,flDfStartRaid,type FlDfHero} from '../src/forgottenDeadForestCombat';
import {flMigrateWorld,flPrepareWorldCandidate,flRestoreWorldGreen,flReadWorld} from '../src/forgottenWorldTransition';
import {flPetEquip,flPetValid,flPetUpgrade,flPetWard,flPetTick,flPetPotionRequest,flPetPotionResult,flPetRouteOptions} from '../src/forgottenPetEquipment';
import {flDfMissionGoal} from '../src/forgottenDeadForestMissions';
import {DEAD_FOREST_MAP as map} from '../src/forgottenDeadForestMap';
import {flGridCombatReach,flGridDistance} from '../src/forgottenRegionalCombat';
import {flMoveInterval} from '../src/forgottenLands';

function naturalGreen(){
 const s=newForgottenLands();
 for(const id of ['wolf0','wolf1','wolf2'])fight(s,id);
 expect(s.stats.moveSpeed).toBeGreaterThanOrEqual(3);expect(flQuestReady(s)).toBe(true);interact(s,'elder');
 for(const id of ['ore1','ore2','ore3','wood1','wood2'] as const)interact(s,id);
 interact(s,'smith');expect(s.quest).toBe(2);
 walk(s,FL_OBJECTS.find(o=>o.id==='merchant')!.p);expect(flBuy(s,'staff')).toBe(true);expect(flEquip(s,0,'staff')).toBe(true);
 for(const id of ['goblin0','goblin1','goblin2'])fight(s,id);
 interact(s,'prisoner');interact(s,'crate2');interact(s,'hiddenChest');interact(s,'chest');interact(s,'relic');interact(s,'scout');expect(s.quest).toBe(3);
 interact(s,'secretGate');fight(s,'hidden');expect(s.kills.hidden).toBe(1);expect(s.stats.regen).toBeGreaterThan(0);
 fight(s,'guard');interact(s,'scout');expect(s.quest).toBe(4);
 fight(s,'king');expect(s.unlockedSlots).toBe(2);expect(flEquip(s,1,'sword')).toBe(true);expect(flEquip(s,2,'axe')).toBe(false);expect(flEquip(s,0,'sword')).toBe(false);
 interact(s,'elder');expect(s.quest).toBe(5);
 // Collect wood from a respawn and build base defense; resources and gold are earned, not seeded.
 interact(s,'wood1');interact(s,'wood2');walk(s,FL_OBJECTS.find(o=>o.id==='bastion')!.p);expect(flFortify(s,'towers')).toBe(true);walk(s,FL_OBJECTS.find(o=>o.id==='bastion')!.p);expect(flFortify(s,'guards')).toBe(true);
 expect(flFortify(s,'autoRepair')).toBe(true);const gold=s.gold;
 for(let waves=0;waves<3;waves++){walk(s,FL_HOME,1);if(!s.raidActive)expect(flStartRaid(s)).toBe(true);for(let n=0;n<900&&s.raidActive;n++){if(s.hp<flMaxHp(s)*.5)flPotion(s);flStep(s);}expect(s.defense).toBe(waves+1);}
 expect(s.gold).toBeGreaterThan(gold);interact(s,'elder');expect(s.completed).toBe(true);

return s;}
import {FORGOTTEN_SAVE_KEY} from '../src/forgottenLands';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY,flOpenWorldStorage,flCommitWorldStorage,flWorldGreenTravelSession,type FlWorldStorageOpen,type FlWorldStorageCommit} from '../src/forgottenWorldStorage';
type Local=ReturnType<typeof flCreateDeadForest>;
const adapter={...FL_DF_COMBAT_ADAPTER,ready:true}; // isolation fixture only, real map/combat/mission engine
class MemoryStorage{
 data=new Map<string,string>();writes:string[]=[];failKey:string|null=null;afterSet:((key:string,value:string)=>void)|null=null;
 getItem(k:string){return this.data.get(k)??null;}
 setItem(k:string,v:string){if(k===this.failKey)throw Error('quota');this.data.set(k,v);this.writes.push(k);this.afterSet?.(k,v);}
}
const open=(r:FlWorldStorageOpen<Local>)=>{if(!r.ok)throw Error(r.reason);return r.session;};
const commit=(r:FlWorldStorageCommit<Local>)=>{if(!r.ok)throw Error(JSON.stringify(r));return r.session;};
function finished(){
 const s=naturalGreen();walk(s,FL_HOME,1);const store=new MemoryStorage();
 store.data.set(FORGOTTEN_SAVE_KEY,serializeForgottenLands(s));store.data.set(FL_LEGACY_BACKUP_KEY,serializeForgottenLands(newForgottenLands()));
 return {s,store,raw:store.getItem(FORGOTTEN_SAVE_KEY),backup:store.getItem(FL_LEGACY_BACKUP_KEY)};
}
function walkDf(s:Local,h:FlDfHero,to:FlPoint,range=1){
 for(let n=0;n<180&&flGridDistance(s.hero,to)>range;n++){const p=flDfPath(s,to,range)[0];expect(p).toBeDefined();expect(flDfMove(s,p)).toBe(true);flDfStep(s,h);}
 expect(flGridDistance(s.hero,to)).toBeLessThanOrEqual(range);
}
function routeTo(s:Local,h:FlDfHero,stage:number){
 let attempts=0;while(s.stage<stage&&attempts++<6000){
 const goal=flDfMissionGoal(s)!;
 const target=goal.kind==='mob'?s.mobs.find(m=>m.id===goal.id): [...map.objects,...map.sites].find(m=>m.id===goal.id);
 if(!target)throw Error('missing goal '+goal.id);
 const p=target.p,range=goal.kind==='mob'?Math.max(...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)):1;
 if(h.hp<flMaxHp(h)*.45)flDfPotion(h);
 const ent=s.mobs.find(m=>m.kind==='ancientEnt')!;
 if(ent.pending?.cells.some(p=>flGridDistance(p,s.hero)===0)){
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const safe=dirs.find(([dx,dy])=>flDfGrid(s).walkable({x:s.hero.x+dx,y:s.hero.y+dy})&&!ent.pending!.cells.some(p=>p.x===s.hero.x+dx&&p.y===s.hero.y+dy));
  if(safe&&s.tick%flMoveInterval(h)===0)flDfMove(s,{x:s.hero.x+safe[0],y:s.hero.y+safe[1]});
 }else if(goal.kind!=='mob'&&flGridDistance(s.hero,p)<=1){if(!flDfInteractResource(s,h,goal.id))throw Error('interact '+goal.id+' '+s.stage);}
 else if(s.tick%flMoveInterval(h)===0){const path=flDfPath(s,p,range,goal.kind==='mob');if(path[0])flDfMove(s,path[0]);}
 flDfStep(s,h,goal.kind==='mob'?goal.id:undefined);
 if(!flReadDeadForest(s))throw Error('invalid local '+s.tick);
 }
 expect(s.stage).toBe(stage);
}
it('first migration refusal/quota/stale v1 leaves both legacy keys and absence of v2 unchanged',()=>{
 const {s,store,raw,backup}=finished(),locked={...FL_DF_COMBAT_ADAPTER,ready:false};
 const legacy=open(flOpenWorldStorage(store,locked));expect(legacy.source).toBe('v1-primary');
 expect(flCommitWorldStorage(store,legacy,0,{region:'green',state:s},locked,'deadforest')).toMatchObject({ok:false,reason:'candidate',candidateReason:'locked'});
 expect(store.writes).toEqual([]);
 const next=open(flOpenWorldStorage(store,adapter));store.failKey=FORGOTTEN_WORLD_SAVE_KEY;
 expect(flCommitWorldStorage(store,next,0,{region:'green',state:s},adapter,'deadforest')).toEqual({ok:false,reason:'write'});
 expect(store.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBeNull();expect(store.getItem(FL_WORLD_BACKUP_KEY)).toBeNull();
 expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(store.getItem(FL_LEGACY_BACKUP_KEY)).toBe(backup);
 store.failKey=null;store.data.set(FORGOTTEN_SAVE_KEY,raw+' ');expect(flCommitWorldStorage(store,next,0,{region:'green',state:s},adapter,'deadforest')).toEqual({ok:false,reason:'conflict'});
 expect(store.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBeNull();
});
it('natural whole Green -> actual DF stages -> mid-save/reload -> Ent+pet -> return and revisit preserves single hero and region progress',()=>{
 const {s,store,raw,backup}=finished();
 let session=open(flOpenWorldStorage(store,adapter));
 session=commit(flCommitWorldStorage(store,session,0,{region:'green',state:s},adapter,'deadforest'));
 expect(session.source).toBe('v2-primary');expect(session.world.activeRegion).toBe('deadforest');
 const oldGreen=JSON.stringify(session.world.regions.green);
 let local=JSON.parse(JSON.stringify(session.world.regions.deadforest!)) as Local,h=JSON.parse(JSON.stringify(session.world.hero)) as FlDfHero;
 routeTo(local,h,2);
 session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local,hero:h},adapter));
 expect(JSON.stringify(session.world.regions.green)).toBe(oldGreen);
 session=open(flOpenWorldStorage(store,adapter));local=JSON.parse(JSON.stringify(session.world.regions.deadforest!));h=JSON.parse(JSON.stringify(session.world.hero));
 routeTo(local,h,5);expect(h.pet).not.toBeNull();expect(local.kills.ancientEnt).toBe(1);
 const reward=JSON.stringify({local,h});expect(flDfInteractResource(local,h,'deadforest:keeper')).toBe(false);expect(JSON.stringify({local,h})).toBe(reward);
 walkDf(local,h,map.home);session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local,hero:h},adapter,'green'));
 expect(session.world.activeRegion).toBe('green');expect(JSON.stringify(session.world.regions.green)).toBe(oldGreen);
 const restored=flRestoreWorldGreen(session.world)!;expect(restored.gold).toBe(h.gold);expect(restored.xp).toBe(h.xp);expect(restored.tick).toBe(s.tick);expect(session.world.hero.pet).toEqual(h.pet);
 session=open(flOpenWorldStorage(store,adapter));session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'green',state:restored,pet:h.pet},adapter,'deadforest'));
 expect(session.world.regions.deadforest).toEqual(local);expect(session.world.hero).toEqual(h);
 expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(store.getItem(FL_LEGACY_BACKUP_KEY)).toBe(backup);
 expect(store.writes.every(k=>k===FORGOTTEN_WORLD_SAVE_KEY||k===FL_WORLD_BACKUP_KEY)).toBe(true);
},30000);
it('v2 stale sessions, mutable in-memory lease, write failure and backup recovery never roll back to legacy',()=>{
 const {s,store,raw}=finished();let a=open(flOpenWorldStorage(store,adapter));
 a=commit(flCommitWorldStorage(store,a,0,{region:'green',state:s},adapter,'deadforest'));
 const b=open(flOpenWorldStorage(store,adapter)),local=a.world.regions.deadforest!,hero=a.world.hero;
 a=commit(flCommitWorldStorage(store,a,a.world.revision,{region:'deadforest',local,hero},adapter));
 expect(flCommitWorldStorage(store,b,b.world.revision,{region:'deadforest',local,hero},adapter)).toEqual({ok:false,reason:'conflict'});
 const current=open(flOpenWorldStorage(store,adapter)),primary=store.getItem(FORGOTTEN_WORLD_SAVE_KEY);
 current.world.revision=999;
 expect(flCommitWorldStorage(store,current,999,{region:'deadforest',local,hero},adapter)).toMatchObject({ok:false,reason:'candidate',candidateReason:'stale'});
 current.world.revision=a.world.revision;
 store.failKey=FORGOTTEN_WORLD_SAVE_KEY;
 const failed=flCommitWorldStorage(store,current,a.world.revision,{region:'deadforest',local,hero},adapter);expect(failed).toMatchObject({ok:false,reason:'write',retrySession:{primaryRaw:primary,backupRaw:primary}});
 expect(store.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBe(primary);
 expect(store.getItem(FL_WORLD_BACKUP_KEY)).toBe(primary);
 store.failKey=null;store.data.set(FORGOTTEN_WORLD_SAVE_KEY,'broken');
 const recovered=open(flOpenWorldStorage(store,adapter));expect(recovered.source).toBe('v2-backup');
 const fixed=commit(flCommitWorldStorage(store,recovered,recovered.world.revision,{region:'deadforest',local:recovered.world.regions.deadforest!,hero:recovered.world.hero},adapter));
 expect(fixed.source).toBe('v2-primary');expect(store.getItem(FL_WORLD_BACKUP_KEY)).toBe(primary);
 store.data.set(FORGOTTEN_WORLD_SAVE_KEY,'bad');store.data.set(FL_WORLD_BACKUP_KEY,'bad');
 expect(flOpenWorldStorage(store,adapter)).toEqual({ok:false,reason:'invalid'});expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);
});
it('first backup quota is warning only after verified primary; competing overwrite before save is not replaced',()=>{
 const {s,store,raw}=finished();let session=open(flOpenWorldStorage(store,adapter));store.failKey=FL_WORLD_BACKUP_KEY;
 const result=flCommitWorldStorage(store,session,0,{region:'green',state:s},adapter,'deadforest');
 expect(result.ok&&result.backupWarning).toBe(true);session=commit(result);
 expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(store.getItem(FL_WORLD_BACKUP_KEY)).toBeNull();
 expect(open(flOpenWorldStorage(store,adapter)).world).toEqual(session.world);
 store.failKey=null;store.afterSet=key=>{if(key===FL_WORLD_BACKUP_KEY)store.data.set(FORGOTTEN_WORLD_SAVE_KEY,'other writer');};
 expect(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local:session.world.regions.deadforest!,hero:session.world.hero},adapter)).toEqual({ok:false,reason:'conflict'});
 expect(store.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBe('other writer');expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);
});
it('verified legacy backup can migrate without overwriting corrupt v1 primary; readback mismatch blocks entry',()=>{
 const {s,store,raw}=finished();
 store.data.set(FL_LEGACY_BACKUP_KEY,raw!);store.data.set(FORGOTTEN_SAVE_KEY,'broken v1');
 const old=open(flOpenWorldStorage(store,adapter));expect(old.source).toBe('v1-backup');
 store.afterSet=key=>{if(key===FORGOTTEN_WORLD_SAVE_KEY)store.data.set(FORGOTTEN_WORLD_SAVE_KEY,'other writer');};
 expect(flCommitWorldStorage(store,old,0,{region:'green',state:s},adapter,'deadforest')).toEqual({ok:false,reason:'verify'});
 expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe('broken v1');expect(store.getItem(FL_LEGACY_BACKUP_KEY)).toBe(raw);
 expect(flOpenWorldStorage(store,adapter)).toEqual({ok:false,reason:'invalid'}); // never silently reopen stale v1 after v2 exists
});

it('travel retains exact previous write lease; no rebase over an unseen concurrent save or v2 migration',()=>{
 const {s,store,raw}=finished();
 let lease=flWorldGreenTravelSession(store,adapter,null,raw)!;
 expect(lease.source).toBe('v1-primary');
 expect(flWorldGreenTravelSession(store,adapter,null,raw+' ')).toBeNull();
 let a=commit(flCommitWorldStorage(store,lease,0,{region:'green',state:s},adapter,'deadforest'));
 expect(flWorldGreenTravelSession(store,adapter,null,raw)).toBeNull();
 const local=a.world.regions.deadforest!,hero=a.world.hero;
 a=commit(flCommitWorldStorage(store,a,a.world.revision,{region:'deadforest',local,hero},adapter,'green'));
 const stale=flRestoreWorldGreen(a.world)!;
 const writer=open(flOpenWorldStorage(store,adapter)),newer=flRestoreWorldGreen(writer.world)!;
 expect(newer.gold).toBeGreaterThan(0);newer.gold--;
 const b=commit(flCommitWorldStorage(store,writer,writer.world.revision,{region:'green',state:newer},adapter));
 lease=flWorldGreenTravelSession(store,adapter,a,null)!;
 expect(lease).toBe(a);
 expect(flCommitWorldStorage(store,lease,lease.world.revision,{region:'green',state:stale},adapter,'deadforest')).toEqual({ok:false,reason:'conflict'});
 expect(open(flOpenWorldStorage(store,adapter)).world).toEqual(b.world);
});

import {dfContractAccept,dfContractBoard,newDfContractBook} from '../src/forgottenDeadForestContracts';
it('pre-contract v2 saves migrate canonical hero, and active Forest contract survives return/revisit and backup recovery',()=>{
 const {s,store,raw,backup}=finished();let session=open(flOpenWorldStorage(store,adapter));
 session=commit(flCommitWorldStorage(store,session,0,{region:'green',state:s},adapter,'deadforest'));
 let local=structuredClone(session.world.regions.deadforest!),hero=structuredClone(session.world.hero);
 routeTo(local,hero,5);walkDf(local,hero,map.home);
 session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local,hero},adapter));
 const old=JSON.parse(session.primaryRaw!);delete old.regions.deadforest.contracts;
 // Exact pre-contract format could remain in both old primary and backup.
 store.data.set(FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(old));store.data.set(FL_WORLD_BACKUP_KEY,JSON.stringify(old));
 session=open(flOpenWorldStorage(store,adapter));expect(session.world.hero).toEqual(hero);
 expect(session.world.regions.deadforest!.contracts).toEqual(newDfContractBook());
 local=structuredClone(session.world.regions.deadforest!);
 const q=dfContractBoard(local,local.contracts).find(q=>q.goals.some(g=>g.kind==='hunt'))!;
 expect(dfContractAccept(local,local.contracts,q.id)).toBe(true);
 const accepted=structuredClone(local.contracts);
 session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local,hero},adapter,'green'));
 const green=flRestoreWorldGreen(session.world)!;
 session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'green',state:green,pet:hero.pet},adapter,'deadforest'));
 expect(session.world.hero).toEqual(hero);expect(session.world.regions.deadforest!.contracts).toEqual(accepted);
 const bad=JSON.parse(session.primaryRaw!);bad.regions.deadforest.contracts.active.id='deadforest:invalid';
 store.data.set(FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(bad));
 const recovered=open(flOpenWorldStorage(store,adapter));expect(recovered.source).toBe('v2-backup');
 expect(recovered.world.activeRegion).toBe('green');expect(recovered.world.hero).toEqual(hero);
 expect(recovered.world.regions.deadforest!.contracts).toEqual(accepted);
 expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(store.getItem(FL_LEGACY_BACKUP_KEY)).toBe(backup);
},30000);

import {flContractBoard,flAcceptContract,flCancelContract} from '../src/forgottenLandsContracts';
it('Green active contract baselines cannot be lowered across v2 captures while normal cancel and reaccept remains legal',()=>{
 const {s,store}=finished();const q=flContractBoard(s,s.contracts).find(q=>q.goals.some(g=>g.kind==='hunt'))!;
 expect(flAcceptContract(s,s.contracts,q.id)).toBe(true);
 const goal=q.goals.find(g=>g.kind==='hunt')!;if(goal.kind!=='hunt')throw Error('hunt');
 // Valid real completed snapshot has earned kills or may accrue a new kill before accepting.
 const k=goal.mob;s.kills[k]+=5;flCancelContract(s.contracts);expect(flAcceptContract(s,s.contracts,q.id)).toBe(true);
 store.setItem(FORGOTTEN_SAVE_KEY,serializeForgottenLands(s));
 let session=open(flOpenWorldStorage(store,adapter));session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'green',state:s},adapter,'deadforest'));
 session=commit(flCommitWorldStorage(store,session,session.world.revision,{region:'deadforest',local:session.world.regions.deadforest!,hero:session.world.hero},adapter,'green'));
 const original=flRestoreWorldGreen(session.world)!;const stale=JSON.parse(JSON.stringify(original)) as typeof original;
 stale.contracts.active!.startKills[k]!--;
 expect(flCommitWorldStorage(store,session,session.world.revision,{region:'green',state:stale},adapter)).toMatchObject({ok:false,reason:'candidate'});
 expect(flCancelContract(original.contracts)).toBe(true);expect(flAcceptContract(original,original.contracts,q.id)).toBe(true);
 expect(flCommitWorldStorage(store,session,session.world.revision,{region:'green',state:original},adapter).ok).toBe(true);
});

it('primary-only quota after our backup refresh returns exact retry lease, never rebases another writer or drops pending progress',()=>{
 const {s,store,raw,backup}=finished();let lease=open(flOpenWorldStorage(store,adapter));
 lease=commit(flCommitWorldStorage(store,lease,0,{region:'green',state:s},adapter,'deadforest'));
 lease=commit(flCommitWorldStorage(store,lease,lease.world.revision,{region:'deadforest',local:lease.world.regions.deadforest!,hero:lease.world.hero},adapter));
 const old=structuredClone(lease.world),hero=structuredClone(old.hero),local=structuredClone(old.regions.deadforest!);hero.gold--;
 const cap={region:'deadforest' as const,local,hero};store.failKey=FORGOTTEN_WORLD_SAVE_KEY;
 const failure=flCommitWorldStorage(store,lease,lease.world.revision,cap,adapter);
 expect(failure).toMatchObject({ok:false,reason:'write'});if(failure.ok||!failure.retrySession)throw Error('no retry lease');
 expect(failure.retrySession.world).toEqual(old);expect(failure.retrySession.primaryRaw).toBe(lease.primaryRaw);expect(failure.retrySession.backupRaw).toBe(lease.primaryRaw);
 expect(store.getItem(FORGOTTEN_WORLD_SAVE_KEY)).toBe(lease.primaryRaw);expect(store.getItem(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(store.getItem(FL_LEGACY_BACKUP_KEY)).toBe(backup);
 store.failKey=null;
 const r=commit(flCommitWorldStorage(store,failure.retrySession,old.revision,cap,adapter));
 expect(r.world.hero.gold).toBe(hero.gold);expect(r.world.revision).toBe(old.revision+1);expect(r.world.regions.deadforest).toEqual(local);
 // External winner after our retry lease is fenced; no auto rebase or duplicate debit.
 expect(flCommitWorldStorage(store,failure.retrySession,old.revision,cap,adapter)).toEqual({ok:false,reason:'conflict'});
 expect(open(flOpenWorldStorage(store,adapter)).world).toEqual(r.world);
});
