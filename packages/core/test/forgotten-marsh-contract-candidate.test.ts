import {expect,it} from 'vitest';
import {MARSH_CONTRACTS,MARSH_CATALOG_READY,marshContractBoard,marshContractAccept,marshContractProgress,marshContractClaim,marshContractCancel,marshContractValidate,marshContractPreserves,newMarshContractBook} from '../src/forgottenCursedMarshContracts';
import {CURSED_MARSH_MAP as map} from '../src/forgottenCursedMarshMap';
import {flCreateCursedMarsh,flMarshInteractResource,flMarshStep,flMarshGrid,flMarshPath,flMarshStartRaid,flReadCursedMarsh,marshId,MARSH_MOBS} from '../src/forgottenCursedMarshCombat';
import {flMarshMissionValid} from '../src/forgottenCursedMarshMissions';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
import {DF_CONTRACTS} from '../src/forgottenDeadForestContracts';
import {CM_CONTRACTS} from '../src/forgottenCrystalMinesContracts';
import {newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
import {flPetUnlock} from '../src/forgottenPetEquipment';
const keeper=map.objects.find(o=>o.id==='marsh:keeper')!;
function complete(){
 const s=flCreateCursedMarsh();s.stage=4;s.claimed=['village','lostScout','herbalist','herb','witchShrine','ward1','ward2','ward3','graveyard','swampRelic','bossGate'].map(marshId);
 for(const k of ['graveGuardian','necromancer'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...keeper.p};
 const h={...flMigrateWorld(serializeForgottenLands(newForgottenLands()))!.hero,pet:flPetUnlock(true,null)};
 h.unlockedSlots=3;h.stats.lifesteal=0;
 expect(flMarshMissionValid(s)).toBe(true);
 expect(marshContractBoard(s,newMarshContractBook())).toEqual([]);
 expect(flMarshInteractResource(s,h,keeper.id)).toBe(true);
 expect(h.stats.lifesteal).toBe(1);
 expect(flReadCursedMarsh(s)).not.toBeNull();
 return {s,h};
}
it('locked candidate: 1000 unique bilingual Marsh contracts, 4000 namespaced globally, regular respawns and routes for every supply',()=>{
 expect(MARSH_CATALOG_READY).toBe(true);
 expect(MARSH_CONTRACTS).toHaveLength(1000);
 for(const k of ['id','descRu','descEn'] as const)expect(new Set(MARSH_CONTRACTS.map(q=>q[k])).size).toBe(1000);
 expect(new Set([...MARSH_CONTRACTS,...CM_CONTRACTS,...DF_CONTRACTS,...FL_GREEN_CONTRACTS].map(q=>q.id)).size).toBe(4000);
 const {s}=complete();
 for(const q of MARSH_CONTRACTS){expect(q.npc).toBe(keeper.id);expect(q.id.startsWith('marsh:v1:')).toBe(true);expect(q.goals.length).toBeLessThanOrEqual(3);expect(new Set(q.goals.map(g=>g.kind==='hunt'?g.species:g.resource)).size).toBe(q.goals.length);
  for(const g of q.goals)if(g.kind==='hunt'){expect(MARSH_MOBS[g.species].respawn).toBeGreaterThan(0);expect(map.spawns.filter(m=>m.species===g.species&&!m.gate).some(m=>flMarshPath(s,m.p,1,true).length>0)).toBe(true);}else{expect(map.objects.filter(o=>o.kind===(g.resource==='wood'?'wood':'ore')).every(o=>flMarshPath(s,o.p,1).length>0)).toBe(true);}
 }
});
it('all 1000 fixture transactions: no claim before actual mission proof, no stock duplication, stable cancel, exact rewards',()=>{
 const {s,h}=complete();const b=s.contracts;const bad=structuredClone(s);bad.kills.necromancer=0;expect(marshContractBoard(bad,b)).toEqual([]);
 for(let i=0;i<1000;i++){const offers=marshContractBoard(s,b),q=offers[0];expect(offers.length).toBeGreaterThan(0);expect(marshContractAccept(s,b,q.id)).toBe(true);expect(marshContractValidate(b,s)).toBe(true);expect(marshContractCancel(b)).toBe(true);expect(marshContractBoard(s,b)).toEqual(offers);expect(marshContractAccept(s,b,q.id)).toBe(true);
  for(const g of q.goals)if(g.kind==='hunt')s.kills[g.species]+=g.need;else h[g.resource]+=g.need;
  const before={...h};const stats=JSON.stringify(h.stats);s.hero={...map.home};expect(marshContractClaim(s,h,b,q.npc)).toBe(false);s.hero={...keeper.p};expect(marshContractClaim(s,h,b,q.npc)).toBe(true);expect(marshContractClaim(s,h,b,q.npc)).toBe(false);for(const k of ['gold','xp','crystals','souls'] as const)expect(h[k]-before[k]).toBe(q.reward[k]);
  for(const r of ['wood','ore'] as const)expect(before[r]-h[r]).toBe(q.goals.reduce((n,g)=>n+(g.kind==='supply'&&g.resource===r?g.need:0),0));expect(JSON.stringify(h.stats)).toBe(stats);
 }
 expect(b.claimed).toHaveLength(1000);expect(marshContractBoard(s,b)).toEqual([]);expect(marshContractValidate(JSON.parse(JSON.stringify(b)),s)).toBe(true);expect(flReadCursedMarsh(s)?.contracts).toEqual(b);const legacy=JSON.parse(JSON.stringify(s));delete legacy.contracts;expect(flReadCursedMarsh(legacy)?.contracts).toEqual(newMarshContractBook());expect(JSON.stringify(b).length).toBeLessThan(90000);
 const duplicate=structuredClone(b);duplicate.claimed[1]=duplicate.claimed[0];expect(marshContractValidate(duplicate,s)).toBe(false);duplicate.claimed[1]=CM_CONTRACTS[0].id;expect(marshContractValidate(duplicate,s)).toBe(false);
},30000);
it('native hero hunt, monotonic baseline and renewable reed/ore cooldown; fort raid cannot advance hunting',()=>{
 const {s,h}=complete(),b=newMarshContractBook(),q=marshContractBoard(s,b)[0],g=q.goals[0];if(g.kind!=='hunt')throw Error('fixture');
 s.kills[g.species]+=3;expect(marshContractAccept(s,b,q.id)).toBe(true);expect(marshContractProgress(s,h,b)[0].done).toBe(0);
 const forged=structuredClone(b);forged.active!.startKills[g.species]!--;expect(marshContractPreserves(s,b,forged)).toBe(false);
 const mob=s.mobs.find(m=>m.kind===g.species&&!m.raid)!;mob.hp=1;s.hero=[{x:mob.p.x+1,y:mob.p.y},{x:mob.p.x-1,y:mob.p.y},{x:mob.p.x,y:mob.p.y+1},{x:mob.p.x,y:mob.p.y-1}].find(p=>flMarshGrid(s).walkable(p))!;
 h.weaponCd.fill(0);flMarshStep(s,h,mob.id);expect(mob.hp).toBe(0);expect(marshContractProgress(s,h,b)[0].done).toBeGreaterThan(0);
 const progress=marshContractProgress(s,h,b);
 for(const id of ['reed1','reed2','bogOre']){const o=map.objects.find(o=>o.id===marshId(id))!;s.hero={...o.p};const r=o.kind==='wood'?'wood':'ore';const prev=h[r];expect(flMarshInteractResource(s,h,o.id)).toBe(true);expect(h[r]).toBe(prev+1);expect(flMarshInteractResource(s,h,o.id)).toBe(false);}
 s.hero={...map.home};s.fort={hp:3,armor:3,towers:3,guards:3,autoRepair:true};s.bastionHp=s.bastionMax=740;expect(flMarshStartRaid(s)).toBe(true);
 h.weaponCd.fill(100000);s.hero={x:1,y:1};let t=0;while(s.raidActive&&t++<1000)flMarshStep(s,h);
 expect(s.raidActive).toBe(false);expect(s.raidKills).toBe(9);expect(marshContractProgress(s,h,b)).toEqual(progress);
 expect(mob.hp).toBe(MARSH_MOBS[mob.kind].hp);
 const node=map.objects.find(o=>o.id==='marsh:reed1')!;s.hero={...node.p};expect(flMarshInteractResource(s,h,node.id)).toBe(true);
});
