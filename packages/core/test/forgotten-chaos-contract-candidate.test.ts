import {expect,it} from 'vitest';
import {CHAOS_CONTRACTS,CHAOS_CATALOG_READY,chaosContractBoard,chaosContractAccept,chaosContractProgress,chaosContractClaim,chaosContractCancel,chaosContractValidate,chaosContractPreserves,newChaosContractBook} from '../src/forgottenChaosLandsContracts';
import {CHAOS_LANDS_MAP as map} from '../src/forgottenChaosLandsMap';
import {flCreateChaosLands,flChaosInteractResource,flChaosStep,flChaosGrid,flChaosPath,flChaosStartRaid,flReadChaosLands,chaosId,CHAOS_MOBS} from '../src/forgottenChaosLandsCombat';
import {flChaosMissionValid} from '../src/forgottenChaosLandsMissions';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
import {DF_CONTRACTS} from '../src/forgottenDeadForestContracts';
import {MARSH_CONTRACTS} from '../src/forgottenCursedMarshContracts';
import {FIRE_CONTRACTS} from '../src/forgottenFireLandsContracts';
import {FROST_CONTRACTS} from '../src/forgottenFrostMountainsContracts';
import {CM_CONTRACTS} from '../src/forgottenCrystalMinesContracts';
import {newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
import {flPetUnlock} from '../src/forgottenPetEquipment';
const keeper=map.objects.find(o=>o.id==='chaos:keeper')!;
function complete(){
 const s=flCreateChaosLands();s.stage=4;s.claimed=['shatteredCamp','lostArchivist','memoryRuins','riftAnchor1','timeSpire','riftAnchor2','matterFracture','riftAnchor3','chaosRelic','chaosSanctum','bossGate'].map(chaosId);
 for(const k of ['chaosGuardian','chaosGod'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...keeper.p};
 const h={...flMigrateWorld(serializeForgottenLands(newForgottenLands()))!.hero,pet:flPetUnlock(true,null)};
 h.unlockedSlots=4;h.stats.lifesteal=1;h.gear.push('emberMantle');
 expect(flChaosMissionValid(s)).toBe(true);
 expect(chaosContractBoard(s,newChaosContractBook())).toEqual([]);
 expect(flChaosInteractResource(s,h,keeper.id,true)).toBe(true);
 expect(h.stats.lifesteal).toBe(1);expect(h.unlockedSlots).toBe(5);expect(h.gear).toContain('emberMantle');
 expect(flReadChaosLands(s)).not.toBeNull();
 return {s,h};
}
it('locked candidate: 1000 unique bilingual Chaos contracts, 7000 namespaced globally, regular respawns and routes for every supply',()=>{
 expect(CHAOS_CATALOG_READY).toBe(true);
 expect(CHAOS_CONTRACTS).toHaveLength(1000);
 for(const k of ['id','descRu','descEn'] as const)expect(new Set(CHAOS_CONTRACTS.map(q=>q[k])).size).toBe(1000);
 expect(new Set([...CHAOS_CONTRACTS,...FIRE_CONTRACTS,...FROST_CONTRACTS,...MARSH_CONTRACTS,...CM_CONTRACTS,...DF_CONTRACTS,...FL_GREEN_CONTRACTS].map(q=>q.id)).size).toBe(7000);
 const {s}=complete();
 for(const q of CHAOS_CONTRACTS){expect(q.npc).toBe(keeper.id);expect(q.id.startsWith('chaos:v1:')).toBe(true);expect(q.goals.length).toBeLessThanOrEqual(3);expect(new Set(q.goals.map(g=>g.kind==='hunt'?g.species:g.resource)).size).toBe(q.goals.length);
  for(const g of q.goals)if(g.kind==='hunt'){expect(CHAOS_MOBS[g.species].respawn).toBeGreaterThan(0);expect(map.spawns.filter(m=>m.species===g.species).some(m=>flChaosPath(s,m.p,1,true).length>0)).toBe(true);}else{expect(map.objects.filter(o=>o.kind===(g.resource==='wood'?'wood':'ore')).every(o=>flChaosPath(s,o.p,1).length>0)).toBe(true);}
 }
});
it('all 1000 fixture transactions: no claim before actual mission proof, no stock duplication, stable cancel, exact rewards',()=>{
 const {s,h}=complete();const b=s.contracts;const bad=structuredClone(s);bad.kills.chaosGod=0;expect(chaosContractBoard(bad,b)).toEqual([]);
 for(let i=0;i<1000;i++){const offers=chaosContractBoard(s,b),q=offers[0];expect(offers.length).toBeGreaterThan(0);expect(chaosContractAccept(s,b,q.id)).toBe(true);expect(chaosContractValidate(b,s)).toBe(true);expect(chaosContractCancel(b)).toBe(true);expect(chaosContractBoard(s,b)).toEqual(offers);expect(chaosContractAccept(s,b,q.id)).toBe(true);
  for(const g of q.goals)if(g.kind==='hunt')s.kills[g.species]+=g.need;else h[g.resource]+=g.need;
  const before={...h};const stats=JSON.stringify(h.stats);s.hero={...map.home};expect(chaosContractClaim(s,h,b,q.npc)).toBe(false);s.hero={...keeper.p};expect(chaosContractClaim(s,h,b,q.npc)).toBe(true);expect(chaosContractClaim(s,h,b,q.npc)).toBe(false);for(const k of ['gold','xp','crystals','souls'] as const)expect(h[k]-before[k]).toBe(q.reward[k]);
  for(const r of ['wood','ore'] as const)expect(before[r]-h[r]).toBe(q.goals.reduce((n,g)=>n+(g.kind==='supply'&&g.resource===r?g.need:0),0));expect(JSON.stringify(h.stats)).toBe(stats);
 }
 expect(b.claimed).toHaveLength(1000);expect(chaosContractBoard(s,b)).toEqual([]);expect(chaosContractValidate(JSON.parse(JSON.stringify(b)),s)).toBe(true);expect(flReadChaosLands(s)?.contracts).toEqual(b);const legacy=JSON.parse(JSON.stringify(s));delete legacy.contracts;expect(flReadChaosLands(legacy)?.contracts).toEqual(newChaosContractBook());expect(JSON.stringify(b).length).toBeLessThan(90000);
 const duplicate=structuredClone(b);duplicate.claimed[1]=duplicate.claimed[0];expect(chaosContractValidate(duplicate,s)).toBe(false);duplicate.claimed[1]=CM_CONTRACTS[0].id;expect(chaosContractValidate(duplicate,s)).toBe(false);
},30000);
it('native hero hunt, monotonic baseline and renewable timber/ore cooldown; fort raid cannot advance hunting',()=>{
 const {s,h}=complete(),b=newChaosContractBook(),q=chaosContractBoard(s,b)[0],g=q.goals[0];if(g.kind!=='hunt')throw Error('fixture');
 s.kills[g.species]+=3;expect(chaosContractAccept(s,b,q.id)).toBe(true);expect(chaosContractProgress(s,h,b)[0].done).toBe(0);
 const forged=structuredClone(b);forged.active!.startKills[g.species]!--;expect(chaosContractPreserves(s,b,forged)).toBe(false);
 const mob=s.mobs.find(m=>m.kind===g.species&&!m.raid)!;mob.hp=1;s.hero=[{x:mob.p.x+1,y:mob.p.y},{x:mob.p.x-1,y:mob.p.y},{x:mob.p.x,y:mob.p.y+1},{x:mob.p.x,y:mob.p.y-1}].find(p=>flChaosGrid(s).walkable(p))!;
 h.weaponCd.fill(0);flChaosStep(s,h,mob.id);expect(mob.hp).toBe(0);expect(chaosContractProgress(s,h,b)[0].done).toBeGreaterThan(0);
 const progress=chaosContractProgress(s,h,b);
 for(const id of ['wood1','wood2','ore1','ore2','ore3']){const o=map.objects.find(o=>o.id===chaosId(id))!;s.hero={...o.p};const r=o.kind==='wood'?'wood':'ore';const prev=h[r];expect(flChaosInteractResource(s,h,o.id)).toBe(true);expect(h[r]).toBe(prev+1);expect(flChaosInteractResource(s,h,o.id)).toBe(false);}
 s.hero={...map.home};s.fort={hp:3,armor:3,towers:3,guards:3,autoRepair:true};s.bastionHp=s.bastionMax=1190;h.gold=10000;expect(flChaosStartRaid(s)).toBe(true);
 h.weaponCd.fill(100000);s.hero={x:1,y:1};let t=0;while(s.raidActive&&t++<1000)flChaosStep(s,h);
 expect(s.raidActive).toBe(false);expect(s.raidKills).toBe(9);expect(chaosContractProgress(s,h,b)).toEqual(progress);
 while(s.tick<mob.respawnAt)flChaosStep(s,h);expect(mob.hp).toBe(CHAOS_MOBS[mob.kind].hp);expect(chaosContractProgress(s,h,b)).toEqual(progress);
 const node=map.objects.find(o=>o.id==='chaos:wood1')!;s.hero={...node.p};expect(flChaosInteractResource(s,h,node.id)).toBe(true);
});

// Real completed v3 fixture, canonical optional contract migration and v4 archive/reset fence.
import fs from 'node:fs';
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flPrepareRebirthCandidate,flPreviewRebirth,flReadRebirthWorld,flRebirthActive} from '../src/forgottenRebirthWorld';
it('canonical v3 upgrade stores real optional Chaos contract, old preview rejected and v4 archive retains claim count only',()=>{
 const a=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
 const seed=fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8');
 const old=flReadRebirthWorld(seed,...a)!;expect(old.v).toBe(3);const prior=flPreviewRebirth(old,'resolve',...a)!;expect(prior).not.toBeNull();
 const active=flRebirthActive(old),s=structuredClone(active.regions.chaos!),h=structuredClone(active.hero);expect(s.contracts).toEqual(newChaosContractBook());
 const q=chaosContractBoard(s,s.contracts).find(q=>q.goals.length===1&&q.goals[0].kind==='supply')!;expect(q).toBeDefined();expect(chaosContractAccept(s,s.contracts,q.id)).toBe(true);
 const g=q.goals[0];if(g.kind!=='supply')throw Error('fixture');
 for(const o of map.objects.filter(o=>o.kind===(g.resource==='wood'?'wood':'ore'))){if(h[g.resource]>=g.need)break;s.hero={...o.p};expect(flChaosInteractResource(s,h,o.id)).toBe(true);}
 s.hero={...keeper.p};expect(chaosContractClaim(s,h,s.contracts,keeper.id)).toBe(true);s.hero={...map.home};
 const captured=flPrepareRebirthCandidate(old,old.revision,{region:'chaos',local:s,hero:h},undefined,...a);if(!captured.ok)throw Error(captured.reason);
 expect(flPrepareRebirthCandidate(captured.world,prior.revision,{region:'rebirth',confirm:true,revision:prior.revision,boon:prior.boon,backupRaw:prior.backupRaw},undefined,...a)).toEqual({ok:false,reason:'stale'});
 const now=flPreviewRebirth(captured.world,'resolve',...a)!;expect(now).not.toBeNull();
 const next=flPrepareRebirthCandidate(captured.world,now.revision,{region:'rebirth',confirm:true,revision:now.revision,boon:now.boon,backupRaw:now.backupRaw},undefined,...a);if(!next.ok||next.world.v!==4)throw Error('rebirth');
 expect(next.world.history.recent[0].regions.chaos.contracts).toBe(1);expect(next.world.active.regions.chaos).toBeUndefined();expect(next.world.active.hero.unlockedSlots).toBe(1);expect(next.world.active.hero.gear).toEqual([]);
 expect(flReadRebirthWorld(JSON.stringify(next.world),...a)).toEqual(next.world);
});
