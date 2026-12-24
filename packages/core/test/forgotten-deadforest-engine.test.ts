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
function route(g:NonNullable<ReturnType<typeof flMigrateGreenSave>>){
const h:FlDfHero={...g.hero,pet:null};const s=flCreateDeadForest();

let attempts=0;
while(!s.completed&&attempts++<6000){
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
 }else if(goal.kind!=='mob'&&flGridDistance(s.hero,p)<=1){
  if(!flDfInteractResource(s,h,goal.id))throw Error('interact '+goal.id+' '+s.stage);
  
 }else if(s.tick%flMoveInterval(h)===0){
  const path=flDfPath(s,p,range,goal.kind==='mob');if(path[0])flDfMove(s,path[0]);
 }
 flDfStep(s,h,goal.kind==='mob'?goal.id:undefined);
 if(!flReadDeadForest(s))throw Error('invalid local '+s.tick+' '+JSON.stringify(s));
}

expect(s.completed).toBe(true);expect(h.pet).toMatchObject({kind:'forestWisp',gear:'trailBell'});expect(h.unlockedSlots).toBe(2);expect(s.kills.ancientEnt).toBe(1);expect(flReadDeadForest(s)).toEqual(s);return {s,h};

}
it('actual Green campaign then real Dead Forest five quests, all three unique bosses and pet grant',()=>{const green=naturalGreen();const g=flMigrateGreenSave(serializeForgottenLands(green))!;const before=JSON.stringify(g.regions.green);const {s,h}=route(g);expect(JSON.stringify(g.regions.green)).toBe(before);expect(s.stage).toBe(5);expect(s.kills.cryptWarden).toBe(1);expect(s.kills.groveGuardian).toBe(1);const saved=JSON.stringify({s,h});expect(flDfInteractResource(s,h,'deadforest:keeper')).toBe(false);expect(JSON.stringify({s,h})).toBe(saved);});

it('actual world transition roundtrip, earned pet and local clocks survive Green return and revisit',()=>{
 const green=naturalGreen();walk(green,FL_HOME,1);const world=flMigrateWorld<ReturnType<typeof flCreateDeadForest>>(serializeForgottenLands(green))!;
 const adapter=FL_DF_COMBAT_ADAPTER;
 const enter=flPrepareWorldCandidate(world,world.revision,{region:'green',state:green},adapter,'deadforest');
 expect(enter.ok).toBe(true);if(!enter.ok)throw Error(enter.reason);
 const prepared=enter.world;const {s,h}=route(flMigrateGreenSave(serializeForgottenLands(green))!);
 for(const p of flDfPath(s,map.home,1)){expect(flDfMove(s,p)).toBe(true);flDfStep(s,h);}
 const back=flPrepareWorldCandidate(prepared,prepared.revision,{region:'deadforest',local:s,hero:h},adapter,'green');
 expect(back.ok).toBe(true);if(!back.ok)throw Error(back.reason);
 const restored=flRestoreWorldGreen(back.world)!;expect(restored.hero).toEqual(green.hero);expect(restored.tick).toBe(green.tick);expect(restored.gold).toBe(h.gold);
 expect(back.world.hero.pet).toEqual(h.pet);
 const loaded=flReadWorld(JSON.stringify(back.world),adapter)!;expect(loaded).toEqual(back.world);
 const revisit=flPrepareWorldCandidate(loaded,loaded.revision,{region:'green',state:restored,pet:loaded.hero.pet},adapter,'deadforest');
 expect(revisit.ok).toBe(true);if(!revisit.ok)throw Error(revisit.reason);
 expect(revisit.world.regions.deadforest).toEqual(s);expect(revisit.world.hero).toEqual(back.world.hero);
 expect(flReadWorld(JSON.stringify({...loaded,hero:{...loaded.hero,pet:null}}),adapter)).toBeNull();
 expect(flReadWorld(JSON.stringify({...prepared,hero:{...prepared.hero,pet:h.pet}}),adapter)).toBeNull();
 expect(flPrepareWorldCandidate(world,world.revision,{region:'green',state:green},{...FL_DF_COMBAT_ADAPTER,ready:false},'deadforest')).toEqual({ok:false,reason:'locked'});
});
it('finite autonomous patrol gives no hunt counters, stats or souls and cannot respawn attackers',()=>{
 const green=naturalGreen(),{s,h}=route(flMigrateGreenSave(serializeForgottenLands(green))!);
 // Isolated max-fort fixture; actual natural path was used for all story milestones.
 s.fort={hp:3,armor:3,towers:3,guards:3,autoRepair:true};s.bastionMax=s.bastionHp=580;
 for(const p of flDfPath(s,map.home,1))flDfMove(s,p);
 expect(flDfStartRaid(s)).toBe(true);
 // Move remote to an empty safe tile and disable weapons (test fixture only).
 s.hero={x:1,y:1};h.weaponCd.fill(100000);
 const before={kills:{...s.kills},souls:h.souls,stats:{...h.stats}};
 let n=0;while(s.raidActive&&n++<1000){flDfStep(s,h);expect(s.mobs.filter(m=>m.raid&&!m.hp).every(m=>!m.respawnAt)).toBe(true);expect(flReadDeadForest(s)).not.toBeNull();}
 expect(s.raidActive).toBe(false);expect(s.patrolRaids).toBe(1);expect(s.raidKills).toBe(9);
 expect({kills:s.kills,souls:h.souls,stats:h.stats}).toEqual(before);
});
it('strict pet equipment purchases, cooldown, ward and real potion gates',()=>{
 const pet={kind:'forestWisp' as const,gear:'wardCharm' as const,cd:0,upgrades:[]};expect(flPetValid(pet,true)).toBe(true);expect(flPetValid(pet,false)).toBe(false);
 expect(flPetUpgrade(pet,'wardCharm',7,true).ok).toBe(false);const upgrade=flPetUpgrade(pet,'wardCharm',8,true);expect(upgrade.ok).toBe(true);if(!upgrade.ok)throw Error('upgrade');expect(upgrade.crystals).toBe(0);
 expect(flPetUpgrade(upgrade.pet,'wardCharm',8,true).ok).toBe(false);
 const impact=flPetWard(upgrade.pet,'hero',9,58,100);expect(impact.damage).toBe(5);expect(impact.pet?.cd).toBe(60);expect(flPetWard(impact.pet,'hero',9,58,100).damage).toBe(9);expect(flPetWard(upgrade.pet,'fort',9,58,100).damage).toBe(9);
 let next=impact.pet;for(let i=0;i<60;i++)next=flPetTick(next);expect(next?.cd).toBe(0);
 next=flPetEquip(next,'medicinePouch',true);expect(flPetPotionRequest(next,29,100,1)).toBe(true);expect(flPetPotionRequest(next,0,100,1)).toBe(false);expect(flPetPotionResult(next,false)).toEqual(next);expect(flPetPotionResult(next,true)?.cd).toBe(60);
 expect(flPetRouteOptions(flPetEquip(next,'trailBell',true),[{id:'secret',known:false,unlocked:true,steps:1},{id:'locked',known:true,unlocked:false,steps:1},{id:'near',known:true,unlocked:true,steps:2}])).toEqual(['near']);
});

import {DF_CONTRACTS,dfContractBoard,dfContractAccept,dfContractCancel,dfContractClaim,dfContractProgress,dfContractPreserves,newDfContractBook} from '../src/forgottenDeadForestContracts';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
it('1000 distinct Forest orders, actual post-story gating, claims and exact local save migration',()=>{
 const fresh=flCreateDeadForest();expect(dfContractBoard(fresh,fresh.contracts)).toEqual([]);
 const legacy=JSON.parse(JSON.stringify(fresh));delete legacy.contracts;expect(flReadDeadForest(legacy)?.contracts).toEqual(newDfContractBook());
 const green=naturalGreen(),{s,h}=route(flMigrateGreenSave(serializeForgottenLands(green))!);
 expect(DF_CONTRACTS).toHaveLength(1000);for(const k of ['id','descRu','descEn'] as const)expect(new Set(DF_CONTRACTS.map(q=>q[k])).size).toBe(1000);
 const greenIds=new Set(FL_GREEN_CONTRACTS.map(q=>q.id));expect(DF_CONTRACTS.every(q=>!greenIds.has(q.id))).toBe(true);
 for(let i=0;i<1000;i++){
  const board=dfContractBoard(s,s.contracts);expect(board.length).toBeGreaterThan(0);expect(board.length).toBeLessThanOrEqual(4);
  const q=board[0];expect(dfContractAccept(s,s.contracts,q.id)).toBe(true);expect(dfContractBoard(s,s.contracts)).toEqual([]);
  expect(dfContractCancel(s.contracts)).toBe(true);expect(dfContractBoard(s,s.contracts)).toEqual(board);expect(dfContractAccept(s,s.contracts,q.id)).toBe(true);
  const before={gold:h.gold,xp:h.xp,crystals:h.crystals,souls:h.souls};
  for(const g of q.goals){if(g.kind==='hunt')s.kills[g.species]+=g.need;else {h.ore+=g.ore;h.wood+=g.wood;}}
  const stock={ore:h.ore,wood:h.wood};const supply=q.goals.find(g=>g.kind==='supply');
  s.hero={...map.home};expect(dfContractClaim(s,h,s.contracts,q.npc)).toBe(false);s.hero={x:21,y:17};
  expect(dfContractClaim(s,h,s.contracts,q.npc)).toBe(true);expect(dfContractClaim(s,h,s.contracts,q.npc)).toBe(false);
  for(const k of ['gold','xp','crystals','souls'] as const)expect(h[k]-before[k]).toBe(q.reward[k]);
  expect(h.ore).toBe(stock.ore-(supply?.kind==='supply'?supply.ore:0));expect(h.wood).toBe(stock.wood-(supply?.kind==='supply'?supply.wood:0));
  expect(flReadDeadForest(s)).not.toBeNull();
 }
 expect(s.contracts.claimed).toHaveLength(1000);expect(dfContractBoard(s,s.contracts)).toEqual([]);expect(flReadDeadForest(s)).toEqual(s);expect(JSON.stringify(s).length).toBeLessThan(150000);
});
it('actual new kills and actual stock gathering advance local orders only, cancellation resets credit',()=>{
 const {s,h}=route(flMigrateGreenSave(serializeForgottenLands(naturalGreen()))!);
 const hunt=dfContractBoard(s,s.contracts).find(q=>q.goals.every(g=>g.kind==='hunt'))!;expect(dfContractAccept(s,s.contracts,hunt.id)).toBe(true);
 const g=hunt.goals[0];if(g.kind!=='hunt')throw Error('hunt fixture');
 const mob=s.mobs.find(m=>m.kind===g.species&&m.hp>0)!;let n=0;
 while(mob.hp>0&&n++<900){const path=flDfPath(s,mob.p,Math.max(...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)),true);if(path[0])flDfMove(s,path[0]);flDfStep(s,h,mob.id);}
 expect(mob.hp).toBe(0);expect(dfContractProgress(s,h,s.contracts)[0].done).toBeGreaterThan(0);expect(flReadDeadForest(s)?.contracts).toEqual(s.contracts);
 expect(dfContractCancel(s.contracts)).toBe(true);expect(dfContractAccept(s,s.contracts,hunt.id)).toBe(true);expect(dfContractProgress(s,h,s.contracts)[0].done).toBe(0);expect(dfContractCancel(s.contracts)).toBe(true);
 const supply=dfContractBoard(s,s.contracts).find(q=>q.goals.every(g=>g.kind==='supply'))!;expect(dfContractAccept(s,s.contracts,supply.id)).toBe(true);
 const request=supply.goals[0];if(request.kind!=='supply')throw Error('supply fixture');
 const k=request.ore?'ore':'wood',o=map.objects.find(o=>o.kind===k)!;const before=h[k];
 for(const p of flDfPath(s,o.p,1))flDfMove(s,p);
 expect(flDfInteractResource(s,h,o.id)).toBe(true);expect(h[k]).toBe(before+1);expect(flDfInteractResource(s,h,o.id)).toBe(false);expect(flReadDeadForest(s)?.contracts).toEqual(s.contracts);
});

it('contract capture cannot lower acceptance baselines or credit historical kills while allowing a real cancellation',()=>{
 const {s,h}=route(flMigrateGreenSave(serializeForgottenLands(naturalGreen()))!);
 const q=dfContractBoard(s,s.contracts).find(q=>q.goals.some(g=>g.kind==='hunt'))!;
 const g=q.goals.find(g=>g.kind==='hunt')!;if(g.kind!=='hunt')throw Error('missing hunt');
 s.kills[g.species]+=5;
 const before=structuredClone(s);
 expect(dfContractAccept(s,s.contracts,q.id)).toBe(true);
 const accepted=structuredClone(s);
 expect(dfContractPreserves(before,accepted)).toBe(true);
 s.contracts.active!.startKills[g.species]!--;
 expect(flReadDeadForest(s)).not.toBeNull(); // structurally valid, but stale baseline
 expect(dfContractPreserves(before,s)).toBe(false);
 expect(dfContractPreserves(accepted,s)).toBe(false);
 expect(dfContractCancel(s.contracts)).toBe(true);
 expect(dfContractPreserves(accepted,s)).toBe(true);
 expect(dfContractAccept(s,s.contracts,q.id)).toBe(true);
 expect(dfContractProgress(s,h,s.contracts).find(p=>p.goal.kind==='hunt')?.done).toBe(0);
 expect(dfContractPreserves(accepted,s)).toBe(true);
});

import {FL_DF_LANDMARKS,flDfBridgeSeal,flDfWorldContext,flDfReturnActivities} from '../src/forgottenDeadForestLandmarks';
import {flDfMissionObjectives} from '../src/forgottenDeadForestMissions';
import {createHash} from 'node:crypto';
it('three extra renewable resource nodes keep all four exact previous collision masks and routes',()=>{
 const fixtures:[('crypt'|'ent')[],string][]=[[[],'f5cc82e2007ce85e8f10c97fff62891a416de2b094fb8d36db34fbd206cd5b1a'],[['crypt'],'1c6883389014752e2ec3c5a63cb4bdc4de5ac1a622909d28bb8e950f654d4ede'],[['ent'],'6ecefd54404a3270cde6230861953ec5ceee916c24df16469f582148835d100c'],[['crypt','ent'],'221c2bb5bff0daa304860d3c63170da621a7f985845b70da0e6d91256a0c3cef']];
 for(const [gates,hash] of fixtures){const a=Array.from({length:map.width*map.height},(_,i)=>Number(map.walkable({x:i%map.width,y:Math.floor(i/map.width)},new Set(gates)))).join('');expect(createHash('sha256').update(a).digest('hex')).toBe(hash);}
 const s=flCreateDeadForest(),h={...flMigrateGreenSave(serializeForgottenLands(naturalGreen()))!.hero,pet:null};
 expect(map.objects.filter(o=>o.kind==='ore')).toHaveLength(3);expect(map.objects.filter(o=>o.kind==='wood')).toHaveLength(3);
 for(const o of map.objects.filter(o=>o.kind==='ore'||o.kind==='wood')){const k=o.kind as 'ore'|'wood',before=h[k];for(const p of flDfPath(s,o.p,1))expect(flDfMove(s,p)).toBe(true);expect(flDfInteractResource(s,h,o.id)).toBe(true);expect(h[k]).toBe(before+1);expect(flDfInteractResource(s,h,o.id)).toBe(false);}
 expect(flReadDeadForest(s)).toEqual(s);
});
it('real visits and three crossings seal, gated discovery, display checklist, no new rewards and migration',()=>{
 const s=flCreateDeadForest(),h={...flMigrateGreenSave(serializeForgottenLands(naturalGreen()))!.hero,pet:null};
 const funds=JSON.stringify(h);expect(s.landmarks).toEqual(['deadforest:landmark:watch']);expect(flDfWorldContext(s)).toHaveLength(2);
 for(const l of FL_DF_LANDMARKS.filter(l=>!l.gate)){for(const p of flDfPath(s,l.p))expect(flDfMove(s,p)).toBe(true);expect(s.landmarks).toContain(l.id);}
 expect(s.landmarks).toHaveLength(8);expect(flDfBridgeSeal(s.landmarks)).toBe(true);expect(s.claimed).toEqual([]);expect(s.stage).toBe(0);expect(JSON.stringify(h)).toBe(funds);
 expect(flDfMissionObjectives(s,0)[0].done).toBe(false);expect(flDfReturnActivities(s)).toEqual([]);
 const old=JSON.parse(JSON.stringify(s));delete old.landmarks;expect(flReadDeadForest(old)?.landmarks).toEqual([]);
 for(const bad of [null,['green.haven'],['deadforest:landmark:crypt'],['deadforest:landmark:watch','deadforest:landmark:watch']])expect(flReadDeadForest({...s,landmarks:bad})).toBeNull();
 const finished=route(flMigrateGreenSave(serializeForgottenLands(naturalGreen()))!);expect(finished.s.landmarks).toContain('deadforest:landmark:crypt');
 expect(flDfMissionObjectives(finished.s,4).every(o=>o.done)).toBe(true);
 for(const l of FL_DF_LANDMARKS)for(const p of flDfPath(finished.s,l.p))flDfMove(finished.s,p);
 expect(finished.s.landmarks).toHaveLength(10);expect(flDfReturnActivities(finished.s).some(a=>a.id==='chronicle')).toBe(false);expect(flReadDeadForest(finished.s)).toEqual(finished.s);
});

import {FL_CM_COMBAT_ADAPTER,flReadCrystalMines,flCmPath,flCmMove,flCmStep,flCmPotion,flCmGrid,flCmInteractResource,flCmEquip,flCmBuy,type FlCrystalMinesCombatSnapshot,type FlCmHero} from '../src/forgottenCrystalMinesCombat';
import {CRYSTAL_MINES_MAP as cmMap} from '../src/forgottenCrystalMinesMap';
import {flCmMissionGoal} from '../src/forgottenCrystalMinesMissions';
import {flReadCrystalWorld,flRestoreCrystalWorldGreen,flPrepareCrystalWorldCandidate} from '../src/forgottenCrystalWorld';
import {flOpenCrystalStorage,flCommitCrystalStorage,flCrystalGreenTravelSession} from '../src/forgottenCrystalStorage';
import {FORGOTTEN_SAVE_KEY,flEffective} from '../src/forgottenLands';
import {flWeaponCooldownTicks} from '../src/forgottenCombatRules';
import {flDfEquip} from '../src/forgottenDeadForestCombat';
import {FORGOTTEN_WORLD_SAVE_KEY} from '../src/forgottenWorldSave';
import {FL_WORLD_BACKUP_KEY,FL_LEGACY_BACKUP_KEY,flOpenWorldStorage} from '../src/forgottenWorldStorage';
it('actual Green + Dead Forest + Crystal combat, atomic Titan keeper reward, storage retry and three-region revisit',()=>{
 const green=naturalGreen();walk(green,FL_HOME,1);
 const raw=serializeForgottenLands(green),oldBackup=serializeForgottenLands(newForgottenLands());
 const bytes=new Map([[FORGOTTEN_SAVE_KEY,raw],[FL_LEGACY_BACKUP_KEY,oldBackup]]);
 let fail=false;const store={getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>{if(fail&&k===FORGOTTEN_WORLD_SAVE_KEY)throw Error('quota');bytes.set(k,v);}};
 const df=FL_DF_COMBAT_ADAPTER,cm=FL_CM_COMBAT_ADAPTER,lockedCm={...cm,ready:false};expect(cm.ready).toBe(true);
 const start=flOpenCrystalStorage(store,df,cm);if(!start.ok)throw Error(start.reason);
 expect(flCrystalGreenTravelSession(store,df,cm,null,raw)).toEqual(start.session);expect(flCrystalGreenTravelSession(store,df,cm,null,raw+' ')).toBeNull();
 const migrate=flCommitCrystalStorage(store,start.session,0,{region:'green',state:green},df,cm,'deadforest');if(!migrate.ok)throw Error(migrate.reason);
 let lease=migrate.session;
 const {s:forest,h:hero}=route(flMigrateGreenSave(raw)!);
 for(const p of flDfPath(forest,map.home,1)){expect(flDfMove(forest,p)).toBe(true);flDfStep(forest,hero);}
 const capture={region:'deadforest' as const,local:forest,hero};
 expect(flCommitCrystalStorage(store,lease,lease.world.revision,capture,df,lockedCm,'crystal')).toMatchObject({ok:false,reason:'candidate',candidateReason:'locked'});
 const preEntry=lease.primaryRaw;
 fail=true;const denied=flCommitCrystalStorage(store,lease,lease.world.revision,capture,df,cm,'crystal');
 if(denied.ok||!denied.retrySession)throw Error('expected expansion retry');
 expect(denied.retrySession.world).toEqual(lease.world);
 expect(bytes.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(preEntry);
 expect(flReadWorld(bytes.get(FL_WORLD_BACKUP_KEY)!,df)).toBeNull();
 expect(flOpenWorldStorage(store,df).ok).toBe(true); // primary is still old
 fail=false;lease=denied.retrySession;
 const entry=flCommitCrystalStorage(store,lease,lease.world.revision,capture,df,cm,'crystal');if(!entry.ok)throw Error(entry.reason);
 lease=entry.session;expect(lease.primaryRaw).toBe(lease.backupRaw);
 expect(flOpenWorldStorage(store,df)).toEqual({ok:false,reason:'invalid'});
 const ordinary=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'crystal',local:lease.world.regions.crystal!,hero:lease.world.hero},df,cm);
 if(!ordinary.ok)throw Error(ordinary.reason);lease=ordinary.session;
 const s=structuredClone(lease.world.regions.crystal!),h=structuredClone(lease.world.hero);
 expect(h.unlockedSlots).toBe(2);expect(flCmEquip(h,2,'sword')).toBe(false);expect(flReadWorld(JSON.stringify(lease.world),df)).toBeNull();
 const oldGreen=structuredClone(lease.world.regions.green),oldForest=structuredClone(lease.world.regions.deadforest!);
 // Force a primary-only quota failure after the backup refresh, using real first mission progress.
 const keeper=cmMap.objects.find(o=>o.id==='crystal:keeper')!;
 for(const p of flCmPath(s,keeper.p,1)){expect(flCmMove(s,p)).toBe(true);flCmStep(s,h);}
 expect(flCmInteractResource(s,h,'crystal:keeper')).toBe(true);expect(s.stage).toBe(1);
 const oldPrimary=lease.primaryRaw;expect(lease.backupRaw).not.toBe(oldPrimary);
 fail=true;const firstFailure=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'crystal',local:s,hero:h},df,cm);
 expect(firstFailure).toMatchObject({ok:false,reason:'write'});if(firstFailure.ok||!firstFailure.retrySession)throw Error('missing retry lease');
 expect(firstFailure.retrySession.world).toEqual(lease.world);expect(bytes.get(FORGOTTEN_WORLD_SAVE_KEY)).toBe(oldPrimary);expect(bytes.get(FL_WORLD_BACKUP_KEY)).toBe(oldPrimary);
 fail=false;const retried=flCommitCrystalStorage(store,firstFailure.retrySession,lease.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!retried.ok)throw Error(retried.reason);lease=retried.session;
 let attempts=0,titanWarning=false;
 while(!s.completed&&attempts++<12000){
  const goal=flCmMissionGoal(s)!;const target=goal.kind==='mob'?s.mobs.find(x=>x.id===goal.id):[...cmMap.objects,...cmMap.sites].find(x=>x.id===goal.id);
  if(!target)throw Error('missing '+goal.id);
  const p=target.p,range=goal.kind==='mob'?Math.max(...h.slots.filter(Boolean).map(id=>FL_WEAPONS[id!].range)):1;
  if(h.hp<flMaxHp(h)*.45)flCmPotion(h);
  const titan=s.mobs.find(m=>m.kind==='stoneTitan')!;
  if(titan.pending)titanWarning=true;
  if(titan.pending?.cells.some(p=>flGridDistance(p,s.hero)===0)){
   const safe=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>flCmGrid(s).walkable({x:s.hero.x+dx,y:s.hero.y+dy})&&!titan.pending!.cells.some(p=>p.x===s.hero.x+dx&&p.y===s.hero.y+dy));
   if(safe&&s.tick%flMoveInterval(h)===0)flCmMove(s,{x:s.hero.x+safe[0],y:s.hero.y+safe[1]});
  }else if(goal.kind!=='mob'&&flGridDistance(s.hero,p)<=1){
   if(s.stage===4&&goal.id==='crystal:keeper'){
    expect(s.kills.stoneTitan).toBe(1);expect(h.unlockedSlots).toBe(2);
    // A real dead Titan is not enough; only its actual final keeper claim unlocks.
    const dead=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!dead.ok)throw Error(dead.reason);lease=dead.session;
    expect(flPrepareCrystalWorldCandidate(lease.world,lease.world.revision,{region:'crystal',local:s,hero:{...h,unlockedSlots:3}},df,cm)).toEqual({ok:false,reason:'invalid'});
    const before={gold:h.gold,xp:h.xp,crystals:h.crystals,souls:h.souls};
    expect(flCmInteractResource(s,h,goal.id)).toBe(true);expect(s.stage).toBe(5);expect(h.unlockedSlots).toBe(3);
    expect([h.gold-before.gold,h.xp-before.xp,h.crystals-before.crystals,h.souls-before.souls]).toEqual([110,110,7,5]);
    const once=JSON.stringify({s,h});expect(flCmInteractResource(s,h,goal.id)).toBe(false);expect(JSON.stringify({s,h})).toBe(once);
    expect(flPrepareCrystalWorldCandidate(lease.world,lease.world.revision,{region:'crystal',local:s,hero:{...h,unlockedSlots:2}},df,cm)).toEqual({ok:false,reason:'invalid'});
    const final=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!final.ok)throw Error(final.reason);const beforeFinal=lease.world;lease=final.session;
    const exactPrimary=lease.primaryRaw!,bad=JSON.parse(exactPrimary);bad.hero.unlockedSlots=2;bytes.set(FORGOTTEN_WORLD_SAVE_KEY,JSON.stringify(bad));
    const recovery=flOpenCrystalStorage(store,df,cm);if(!recovery.ok)throw Error(recovery.reason);
    expect(recovery.session.source).toBe('v2-backup');expect(recovery.session.world).toEqual(beforeFinal);
    bytes.set(FORGOTTEN_WORLD_SAVE_KEY,exactPrimary); // test restores verified bytes before continuing
    break;
   }
   if(!flCmInteractResource(s,h,goal.id))throw Error('interact '+goal.id+' '+s.stage);
  }else if(s.tick%flMoveInterval(h)===0){const path=flCmPath(s,p,range,goal.kind==='mob');if(path[0])flCmMove(s,path[0]);}
  flCmStep(s,h,goal.kind==='mob'?goal.id:undefined);
  if(!flReadCrystalMines(s))throw Error('invalid Crystal local tick '+s.tick+' stage '+s.stage);
 }
 expect(s.completed).toBe(true);expect(s.stage).toBe(5);expect(titanWarning).toBe(true);
 const merchant=cmMap.objects.find(o=>o.id==='crystal:merchant')!;
 for(const p of flCmPath(s,merchant.p,1)){expect(flCmMove(s,p)).toBe(true);flCmStep(s,h);}
 if(!h.owned.includes('hammer'))expect(flCmBuy(s,h,'hammer')).toBe(true);
 expect(flCmEquip(h,2,'hammer')).toBe(true);expect(h.weaponCd[2]).toBeGreaterThanOrEqual(flWeaponCooldownTicks(FL_WEAPONS.hammer.interval,flEffective(h,'attackSpeed')));
 for(const p of flCmPath(s,cmMap.home,1)){expect(flCmMove(s,p)).toBe(true);flCmStep(s,h);}
 const local=structuredClone(s),shared=structuredClone(h),stale=lease;
 const back=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'crystal',local:s,hero:h},df,cm,'deadforest');if(!back.ok)throw Error(back.reason);lease=back.session;
 expect(flCommitCrystalStorage(store,stale,stale.world.revision,{region:'crystal',local:s,hero:h},df,cm,'deadforest')).toEqual({ok:false,reason:'conflict'});
 const home=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'deadforest',local:oldForest,hero:shared},df,cm,'green');if(!home.ok)throw Error(home.reason);lease=home.session;
 const restored=flRestoreCrystalWorldGreen(lease.world,df,cm)!;expect(restored.slots[2]).toBe('hammer');expect(restored.unlockedSlots).toBe(3);expect(restored.weaponCd).toEqual(shared.weaponCd);expect(readForgottenLands(serializeForgottenLands(restored))).toBeNull();
 const travelLease=flCrystalGreenTravelSession(store,df,cm,lease,null)!;expect(travelLease).toBe(lease);expect(flCrystalGreenTravelSession(store,df,cm,null,raw)).toBeNull();
 const f=flCommitCrystalStorage(store,travelLease,travelLease.world.revision,{region:'green',state:restored,pet:shared.pet},df,cm,'deadforest');if(!f.ok)throw Error(f.reason);lease=f.session;
 const again=flCommitCrystalStorage(store,lease,lease.world.revision,{region:'deadforest',local:oldForest,hero:shared},df,cm,'crystal');if(!again.ok)throw Error(again.reason);lease=again.session;
 expect(lease.world.regions.crystal).toEqual(local);expect(lease.world.regions.deadforest).toEqual(oldForest);expect(lease.world.regions.green).toEqual(oldGreen);expect(lease.world.hero).toEqual(shared);
 expect(flReadCrystalWorld(lease.primaryRaw,df,cm)).toEqual(lease.world);
 expect(flReadCrystalWorld(lease.primaryRaw,df,lockedCm)).toBeNull();
 expect(bytes.get(FORGOTTEN_SAVE_KEY)).toBe(raw);expect(bytes.get(FL_LEGACY_BACKUP_KEY)).toBe(oldBackup);
},60000);

it('three-slot swap cooldown floor is shared in Green, Forest and Crystal; two slots remain legacy',()=>{
 const hero=newForgottenLands();hero.owned.push('axe','hammer','staff');hero.stats.attackSpeed=15;
 for(const [equip,label] of [[flEquip,'Green'],[flDfEquip,'Forest'],[flCmEquip,'Crystal']] as const){
  const h={...structuredClone(hero),pet:null};h.unlockedSlots=2;h.slots=['sword','axe',null,null,null];h.weaponCd=[0,0,0,0,0];
  expect(equip(h,1,'hammer'),label).toBe(true);expect(h.weaponCd[1],label).toBe(1);
  h.unlockedSlots=3;h.slots=['sword','axe','staff',null,null];h.weaponCd.fill(0);
  expect(equip(h,2,'hammer'),label).toBe(true);expect(h.weaponCd[2],label).toBe(flWeaponCooldownTicks(FL_WEAPONS.hammer.interval,flEffective(h,'attackSpeed')));
  h.weaponCd[2]=0;expect(equip(h,2,'staff'),label).toBe(true);expect(h.weaponCd[2],label).toBe(flWeaponCooldownTicks(FL_WEAPONS.staff.interval,flEffective(h,'attackSpeed')));
 }
});
