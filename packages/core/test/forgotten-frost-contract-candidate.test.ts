import {expect,it} from 'vitest';
import {FROST_CONTRACTS,FROST_CATALOG_READY,frostContractBoard,frostContractAccept,frostContractProgress,frostContractClaim,frostContractCancel,frostContractValidate,frostContractPreserves,newFrostContractBook} from '../src/forgottenFrostMountainsContracts';
import {FROST_MOUNTAINS_MAP as map} from '../src/forgottenFrostMountainsMap';
import {flCreateFrostMountains,flFrostInteractResource,flFrostStep,flFrostGrid,flFrostPath,flFrostStartRaid,flReadFrostMountains,frostId,FROST_MOBS} from '../src/forgottenFrostMountainsCombat';
import {flFrostMissionValid} from '../src/forgottenFrostMountainsMissions';
import {FL_GREEN_CONTRACTS} from '../src/forgottenLandsContracts';
import {DF_CONTRACTS} from '../src/forgottenDeadForestContracts';
import {MARSH_CONTRACTS} from '../src/forgottenCursedMarshContracts';
import {CM_CONTRACTS} from '../src/forgottenCrystalMinesContracts';
import {newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {flMigrateWorld} from '../src/forgottenWorldTransition';
import {flPetUnlock} from '../src/forgottenPetEquipment';
const keeper=map.objects.find(o=>o.id==='frost:keeper')!;
function complete(){
 const s=flCreateFrostMountains();s.stage=4;s.claimed=['valleyCamp','supplyToken','mountainScout','climber','iceSeal','summitKeeper','bossGate'].map(frostId);
 for(const k of ['summitGuardian','frostDragon'] as const){s.kills[k]=1;s.mobs.find(m=>m.kind===k)!.hp=0;}
 s.hero={...keeper.p};
 const h={...flMigrateWorld(serializeForgottenLands(newForgottenLands()))!.hero,pet:flPetUnlock(true,null)};
 h.unlockedSlots=3;h.stats.lifesteal=1;
 expect(flFrostMissionValid(s)).toBe(true);
 expect(frostContractBoard(s,newFrostContractBook())).toEqual([]);
 expect(flFrostInteractResource(s,h,keeper.id,true)).toBe(true);
 expect(h.stats.lifesteal).toBe(1);expect(h.unlockedSlots).toBe(4);
 expect(flReadFrostMountains(s)).not.toBeNull();
 return {s,h};
}
it('locked candidate: 1000 unique bilingual Frost contracts, 5000 namespaced globally, regular respawns and routes for every supply',()=>{
 expect(FROST_CATALOG_READY).toBe(true);
 expect(FROST_CONTRACTS).toHaveLength(1000);
 for(const k of ['id','descRu','descEn'] as const)expect(new Set(FROST_CONTRACTS.map(q=>q[k])).size).toBe(1000);
 expect(new Set([...FROST_CONTRACTS,...MARSH_CONTRACTS,...CM_CONTRACTS,...DF_CONTRACTS,...FL_GREEN_CONTRACTS].map(q=>q.id)).size).toBe(5000);
 const {s}=complete();
 for(const q of FROST_CONTRACTS){expect(q.npc).toBe(keeper.id);expect(q.id.startsWith('frost:v1:')).toBe(true);expect(q.goals.length).toBeLessThanOrEqual(3);expect(new Set(q.goals.map(g=>g.kind==='hunt'?g.species:g.resource)).size).toBe(q.goals.length);
  for(const g of q.goals)if(g.kind==='hunt'){expect(FROST_MOBS[g.species].respawn).toBeGreaterThan(0);expect(map.spawns.filter(m=>m.species===g.species).some(m=>flFrostPath(s,m.p,1,true).length>0)).toBe(true);}else{expect(map.objects.filter(o=>o.kind===(g.resource==='wood'?'wood':'ore')).every(o=>flFrostPath(s,o.p,1).length>0)).toBe(true);}
 }
});
it('all 1000 fixture transactions: no claim before actual mission proof, no stock duplication, stable cancel, exact rewards',()=>{
 const {s,h}=complete();const b=s.contracts;const bad=structuredClone(s);bad.kills.frostDragon=0;expect(frostContractBoard(bad,b)).toEqual([]);
 for(let i=0;i<1000;i++){const offers=frostContractBoard(s,b),q=offers[0];expect(offers.length).toBeGreaterThan(0);expect(frostContractAccept(s,b,q.id)).toBe(true);expect(frostContractValidate(b,s)).toBe(true);expect(frostContractCancel(b)).toBe(true);expect(frostContractBoard(s,b)).toEqual(offers);expect(frostContractAccept(s,b,q.id)).toBe(true);
  for(const g of q.goals)if(g.kind==='hunt')s.kills[g.species]+=g.need;else h[g.resource]+=g.need;
  const before={...h};const stats=JSON.stringify(h.stats);s.hero={...map.home};expect(frostContractClaim(s,h,b,q.npc)).toBe(false);s.hero={...keeper.p};expect(frostContractClaim(s,h,b,q.npc)).toBe(true);expect(frostContractClaim(s,h,b,q.npc)).toBe(false);for(const k of ['gold','xp','crystals','souls'] as const)expect(h[k]-before[k]).toBe(q.reward[k]);
  for(const r of ['wood','ore'] as const)expect(before[r]-h[r]).toBe(q.goals.reduce((n,g)=>n+(g.kind==='supply'&&g.resource===r?g.need:0),0));expect(JSON.stringify(h.stats)).toBe(stats);
 }
 expect(b.claimed).toHaveLength(1000);expect(frostContractBoard(s,b)).toEqual([]);expect(frostContractValidate(JSON.parse(JSON.stringify(b)),s)).toBe(true);expect(flReadFrostMountains(s)?.contracts).toEqual(b);const legacy=JSON.parse(JSON.stringify(s));delete legacy.contracts;expect(flReadFrostMountains(legacy)?.contracts).toEqual(newFrostContractBook());expect(JSON.stringify(b).length).toBeLessThan(90000);
 const duplicate=structuredClone(b);duplicate.claimed[1]=duplicate.claimed[0];expect(frostContractValidate(duplicate,s)).toBe(false);duplicate.claimed[1]=CM_CONTRACTS[0].id;expect(frostContractValidate(duplicate,s)).toBe(false);
},30000);
it('native hero hunt, monotonic baseline and renewable pine/ore cooldown; fort raid cannot advance hunting',()=>{
 const {s,h}=complete(),b=newFrostContractBook(),q=frostContractBoard(s,b)[0],g=q.goals[0];if(g.kind!=='hunt')throw Error('fixture');
 s.kills[g.species]+=3;expect(frostContractAccept(s,b,q.id)).toBe(true);expect(frostContractProgress(s,h,b)[0].done).toBe(0);
 const forged=structuredClone(b);forged.active!.startKills[g.species]!--;expect(frostContractPreserves(s,b,forged)).toBe(false);
 const mob=s.mobs.find(m=>m.kind===g.species&&!m.raid)!;mob.hp=1;s.hero=[{x:mob.p.x+1,y:mob.p.y},{x:mob.p.x-1,y:mob.p.y},{x:mob.p.x,y:mob.p.y+1},{x:mob.p.x,y:mob.p.y-1}].find(p=>flFrostGrid(s).walkable(p))!;
 h.weaponCd.fill(0);flFrostStep(s,h,mob.id);expect(mob.hp).toBe(0);expect(frostContractProgress(s,h,b)[0].done).toBeGreaterThan(0);
 const progress=frostContractProgress(s,h,b);
 for(const id of ['wood1','wood2','ore1','ore2','ore3']){const o=map.objects.find(o=>o.id===frostId(id))!;s.hero={...o.p};const r=o.kind==='wood'?'wood':'ore';const prev=h[r];expect(flFrostInteractResource(s,h,o.id)).toBe(true);expect(h[r]).toBe(prev+1);expect(flFrostInteractResource(s,h,o.id)).toBe(false);}
 s.hero={...map.home};s.fort={hp:3,armor:3,towers:3,guards:3,autoRepair:true};s.bastionHp=s.bastionMax=840;expect(flFrostStartRaid(s)).toBe(true);
 h.weaponCd.fill(100000);s.hero={x:1,y:1};let t=0;while(s.raidActive&&t++<1000)flFrostStep(s,h);
 expect(s.raidActive).toBe(false);expect(s.raidKills).toBe(9);expect(frostContractProgress(s,h,b)).toEqual(progress);
 while(s.tick<mob.respawnAt)flFrostStep(s,h);expect(mob.hp).toBe(FROST_MOBS[mob.kind].hp);expect(frostContractProgress(s,h,b)).toEqual(progress);
 const node=map.objects.find(o=>o.id==='frost:wood1')!;s.hero={...node.p};expect(flFrostInteractResource(s,h,node.id)).toBe(true);
});
