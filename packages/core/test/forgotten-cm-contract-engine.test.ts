import {expect,it} from 'vitest';
import {newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
import {flPrepareCrystalWorldCandidate,flReadCrystalWorld} from '../src/forgottenCrystalWorld';
import {flCreateDeadForest,flReadDeadForest,dfId,FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {flPetUnlock} from '../src/forgottenPetEquipment';
import {CRYSTAL_MINES_MAP as map} from '../src/forgottenCrystalMinesMap';
import {flCreateCrystalMines,flReadCrystalMines,flCmInteractResource,flCmGrid,flCmStep,flCmEquip,flCmStartRaid,cmId,CM_MOBS,FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {CM_CATALOG_READY,CM_CONTRACTS,cmContractAccept,cmContractBoard,cmContractCancel,cmContractClaim,cmContractProgress,newCmContractBook,cmContractValidate} from '../src/forgottenCrystalMinesContracts';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
import {DF_CONTRACTS} from '../src/forgottenDeadForestContracts';
const forest=()=>{
 const d=flCreateDeadForest();d.stage=5;d.completed=true;d.claimed=['camp','rescue','shrine','cryptGate','secretChest','ruin','relic','bossGate'].map(dfId);
 for(const k of ['cryptWarden','groveGuardian','ancientEnt'] as const){d.kills[k]=1;d.mobs.find(m=>m.kind===k)!.hp=0;}
 expect(flReadDeadForest(d)).not.toBeNull();return d;
};
const mine=()=>{
 const s=flCreateCrystalMines();s.stage=4;s.claimed=['collapsedShaft','minerRescue','westVein','eastVein','relay','crystalRelic','bossGate'].map(cmId);
 for(const k of ['ore1','ore2','ore3'])s.nodes[cmId(k)]=90;
 for(const k of ['titanGuardian','stoneTitan'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...map.objects.find(o=>o.id==='crystal:keeper')!.p};expect(flReadCrystalMines(s)).not.toBeNull();return s;
};
const setup=()=>{
 const g=newForgottenLands();Object.assign(g,{quest:6,completed:true,defense:3,unlockedSlots:2});g.kills.king=1;
 const w=flMigrateWorld<ReturnType<typeof forest>>(serializeForgottenLands(g))!;
 const df={...FL_DF_COMBAT_ADAPTER,ready:true},cm={...FL_CM_COMBAT_ADAPTER,ready:true};
 const enter=flPrepareCrystalWorldCandidate(w,w.revision,{region:'green',state:g},df,cm,'deadforest');if(!enter.ok)throw Error(enter.reason);
 const d=forest(),h={...enter.world.hero,pet:flPetUnlock(true,null)};
 const enterMine=flPrepareCrystalWorldCandidate(enter.world,enter.world.revision,{region:'deadforest',local:d,hero:h},df,cm,'crystal');if(!enterMine.ok)throw Error(enterMine.reason);
 const s=mine();expect(cmContractBoard(s,s.contracts)).toEqual([]);
 expect(h.unlockedSlots).toBe(2);expect(flCmInteractResource(s,h,'crystal:keeper')).toBe(true);expect(h.unlockedSlots).toBe(3);expect(s.completed).toBe(true);
 const complete=flPrepareCrystalWorldCandidate(enterMine.world,enterMine.world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!complete.ok)throw Error(complete.reason);
 return {s,h,world:complete.world,df,cm};
};
it('inactive production flags, actual Titan milestone and local credits, atomic world return/revisit, ore regeneration and raid exclusion',()=>{
 expect(CM_CATALOG_READY).toBe(true);expect(map.ready).toBe(true);expect(FL_CM_COMBAT_ADAPTER.ready).toBe(true);
 const {s,h,world,df,cm}=setup();
 const q=cmContractBoard(s,s.contracts)[0],goal=q.goals[0];if(goal.kind!=='hunt')throw Error('fixture');
 // Existing pre-accept history must not count in the new contract.
 s.kills[goal.species]+=5;expect(cmContractAccept(s,s.contracts,q.id)).toBe(true);expect(cmContractProgress(s,h,s.contracts)[0].done).toBe(0);
 const accepted=flPrepareCrystalWorldCandidate(world,world.revision,{region:'crystal',local:s,hero:h},df,cm);if(!accepted.ok)throw Error(accepted.reason);
 const bad=structuredClone(s);bad.contracts.active!.startKills[goal.species]!--;
 expect(flReadCrystalMines(bad)).not.toBeNull();expect(flPrepareCrystalWorldCandidate(accepted.world,accepted.world.revision,{region:'crystal',local:bad,hero:h},df,cm)).toEqual({ok:false,reason:'invalid'});
 h.owned.push('axe','staff');expect(flCmEquip(h,1,'axe')).toBe(true);expect(flCmEquip(h,2,'staff')).toBe(true);h.weaponCd.fill(0);
 const mob=s.mobs.find(m=>m.kind===goal.species)!;mob.hp=1;const near=[{x:mob.p.x+1,y:mob.p.y},{x:mob.p.x-1,y:mob.p.y},{x:mob.p.x,y:mob.p.y+1},{x:mob.p.x,y:mob.p.y-1}].find(p=>flCmGrid(s).walkable(p))!;s.hero=near;
 flCmStep(s,h,mob.id);expect(mob.hp).toBe(0);expect(mob.heroCredit).toBe(true);expect(cmContractProgress(s,h,s.contracts)[0].done).toBeGreaterThan(0);expect(flReadCrystalMines(s)).not.toBeNull();
 const progress=cmContractProgress(s,h,s.contracts);s.hero={...map.home};
 const back=flPrepareCrystalWorldCandidate(accepted.world,accepted.world.revision,{region:'crystal',local:s,hero:h},df,cm,'deadforest');if(!back.ok)throw Error(back.reason);
 const read=flReadCrystalWorld(JSON.stringify(back.world),df,cm)!;expect(read.regions.crystal!.contracts).toEqual(s.contracts);
 const revisit=flPrepareCrystalWorldCandidate(read,read.revision,{region:'deadforest',local:read.regions.deadforest!,hero:read.hero},df,cm,'crystal');if(!revisit.ok)throw Error(revisit.reason);
 expect(cmContractProgress(revisit.world.regions.crystal!,revisit.world.hero,revisit.world.regions.crystal!.contracts)).toEqual(progress);
 expect(revisit.world.hero.unlockedSlots).toBe(3);
 s.hero={x:1,y:1};const due=mob.respawnAt;while(s.tick<due)flCmStep(s,h);expect(mob.hp).toBe(CM_MOBS[mob.kind].hp);expect(mob.heroCredit).toBeUndefined();expect(cmContractProgress(s,h,s.contracts)).toEqual(progress);
 const ore=map.objects.find(o=>o.id==='crystal:ore1')!;s.hero={...ore.p};let prev=h.ore;if((s.nodes[ore.id]??0)>s.tick){s.hero={x:1,y:1};while(s.tick<s.nodes[ore.id]!)flCmStep(s,h);s.hero={...ore.p};}
 expect(flCmInteractResource(s,h,ore.id)).toBe(true);expect(h.ore).toBe(prev+1);expect(flCmInteractResource(s,h,ore.id)).toBe(false);const next=s.nodes[ore.id]!;s.hero={x:1,y:1};while(s.tick<next)flCmStep(s,h);s.hero={...ore.p};expect(flCmInteractResource(s,h,ore.id)).toBe(true);expect(h.ore).toBe(prev+2);expect(flReadCrystalMines(s)).not.toBeNull();
 s.fort={hp:3,armor:3,towers:3,guards:3,autoRepair:true};s.bastionHp=s.bastionMax=660;s.hero={...map.home};expect(flCmStartRaid(s)).toBe(true);s.hero={x:1,y:1};h.weaponCd.fill(100000);const before=cmContractProgress(s,h,s.contracts);let tick=0;while(s.raidActive&&tick++<1000){flCmStep(s,h);expect(flReadCrystalMines(s)).not.toBeNull();}
 expect(s.raidActive).toBe(false);expect(s.raidKills).toBe(9);expect(s.patrolRaids).toBe(1);expect(cmContractProgress(s,h,s.contracts)).toEqual(before);
});
it('actual local reader migration and all 1000 claim fixture transactions with namespaced IDs',()=>{
 const {s,h}=setup();expect(CM_CONTRACTS).toHaveLength(1000);for(const k of ['id','descRu','descEn'] as const)expect(new Set(CM_CONTRACTS.map(q=>q[k])).size).toBe(1000);
 expect(new Set([...CM_CONTRACTS,...FL_GREEN_CONTRACTS,...DF_CONTRACTS].map(q=>q.id)).size).toBe(3000);
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.contracts;expect(flReadCrystalMines(legacy)?.contracts).toEqual(newCmContractBook());
 for(let i=0;i<1000;i++){const b=s.contracts,offers=cmContractBoard(s,b);expect(offers.length).toBeGreaterThan(0);const q=offers[0];expect(cmContractAccept(s,b,q.id)).toBe(true);expect(cmContractValidate(b,s)).toBe(true);expect(cmContractCancel(b)).toBe(true);expect(cmContractBoard(s,b)).toEqual(offers);expect(cmContractAccept(s,b,q.id)).toBe(true);for(const g of q.goals){if(g.kind==='hunt')s.kills[g.species]+=g.need;else h.ore+=g.ore;}
  s.hero={...map.home};expect(cmContractClaim(s,h,b,q.npc)).toBe(false);s.hero={...map.objects.find(o=>o.id===q.npc)!.p};const before={...h};expect(cmContractClaim(s,h,b,q.npc)).toBe(true);expect(cmContractClaim(s,h,b,q.npc)).toBe(false);for(const k of ['gold','xp','crystals','souls'] as const)expect(h[k]-before[k]).toBe(q.reward[k]);expect(before.ore-h.ore).toBe(q.goals.reduce((n,g)=>n+(g.kind==='supply'?g.ore:0),0));expect(flReadCrystalMines(s)).not.toBeNull();
 }expect(s.contracts.claimed).toHaveLength(1000);expect(cmContractBoard(s,s.contracts)).toEqual([]);expect(JSON.stringify(s).length).toBeLessThan(150000);
 const duplicate=structuredClone(s);duplicate.contracts.claimed.push(duplicate.contracts.claimed[0]);expect(flReadCrystalMines(duplicate)).toBeNull();const foreign=structuredClone(s);foreign.contracts.claimed[0]=DF_CONTRACTS[0].id;expect(flReadCrystalMines(foreign)).toBeNull();
},30000);
