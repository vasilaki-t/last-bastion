import {it,expect} from 'vitest';
import fs from 'node:fs';
import {flMaxHp,flLevel,type FlPoint,type FlWeaponId} from '../src/forgottenLands';
import {flGridDistance,flGridCombatReach,type FlCombatGrid} from '../src/forgottenRegionalCombat';
import {flRebirthCombatFactors} from '../src/forgottenRebirthCombat';
import {flReadRebirthWorld,flRebirthActive,flPrepareRebirthCandidate} from '../src/forgottenRebirthWorld';
import type {FlTravellingHero} from '../src/forgottenWorldTransition';
import * as df from '../src/forgottenDeadForestCombat';
import * as cm from '../src/forgottenCrystalMinesCombat';
import * as ma from '../src/forgottenCursedMarshCombat';
import * as wi from '../src/forgottenFrostMountainsCombat';
import * as fi from '../src/forgottenFireLandsCombat';
import * as ch from '../src/forgottenChaosLandsCombat';
import {DEAD_FOREST_MAP} from '../src/forgottenDeadForestMap';
import {CRYSTAL_MINES_MAP} from '../src/forgottenCrystalMinesMap';
import {CURSED_MARSH_MAP} from '../src/forgottenCursedMarshMap';
import {FROST_MOUNTAINS_MAP} from '../src/forgottenFrostMountainsMap';
import {FIRE_LANDS_MAP} from '../src/forgottenFireLandsMap';
import {CHAOS_LANDS_MAP} from '../src/forgottenChaosLandsMap';
const a=[df.FL_DF_COMBAT_ADAPTER,cm.FL_CM_COMBAT_ADAPTER,ma.FL_MARSH_COMBAT_ADAPTER,wi.FL_FROST_COMBAT_ADAPTER,fi.FL_FIRE_COMBAT_ADAPTER,ch.FL_CHAOS_COMBAT_ADAPTER] as const;
type Mob={id:string;hp:number;p:FlPoint;raid?:boolean};
type Local={hero:FlPoint;mobs:Mob[];raidActive:boolean;patrolRaids:number;raidKills:number;tick:number;bastionHp:number;bastionMax:number};
type H=FlTravellingHero;
type Ops<S extends Local>={multiEarly?:boolean;home:FlPoint;bastion:FlPoint;autoRepair:(s:S,h:H)=>boolean;potion:(h:H)=>boolean;start:(s:S)=>boolean;move:(s:S,p:FlPoint)=>boolean;path:(s:S,p:FlPoint,r?:number,c?:boolean)=>FlPoint[];grid:(s:S)=>FlCombatGrid;step:(s:S,h:H,id?:string)=>void;ability:(s:S,h:H,cycle:string)=>boolean;equip:(h:H,i:number,id:FlWeaponId|null)=>boolean;read:(raw:unknown)=>S|null};
function fight<S extends Local>(s:S,h:H,ops:Ops<S>,cycle:string){
 for(const q of ops.path(s,ops.bastion,1))expect(ops.move(s,q)).toBe(true);expect(ops.autoRepair(s,h)).toBe(true);
 for(const q of ops.path(s,ops.home))expect(ops.move(s,q)).toBe(true);
 let reduced=false;const reduce=()=>{for(let i=1;i<5;i++)expect(ops.equip(h,i,null)).toBe(true);expect(ops.equip(h,0,'hammer')).toBe(true);reduced=true;};if(!ops.multiEarly)reduce();
 const prior=s.patrolRaids,initialKills=s.raidKills;expect(ops.start(s)).toBe(true);const n=s.mobs.filter(m=>m.raid).length;
 for(let t=0;t<1800;t++){
  const live=s.mobs.filter(m=>m.raid&&m.hp>0).sort((x,y)=>flGridDistance(s.hero,x.p)-flGridDistance(s.hero,y.p));expect(live.length).toBeGreaterThan(0);
  const m=live[0];if(!reduced&&live.length<=3)reduce();
  if(live.length===1&&h.abilityCd===0&&(h.abilityUnlocked||h.shards>0)&&m.hp<=(20+flLevel(h)*3)*flRebirthCombatFactors(cycle).hero&&flGridCombatReach(ops.grid(s),s.hero,m.p,3)){
   const kills=s.raidKills,gold=h.gold;expect(Number.isInteger(s.bastionHp)).toBe(false);expect(ops.read(s)).toEqual(s);for(const hp of [0,-1,Infinity,NaN,s.bastionMax+.1])expect(ops.read({...s,bastionHp:hp})).toBeNull();
   expect(ops.ability(s,h,cycle)).toBe(true);expect(s.raidActive).toBe(false);expect(s.raidKills).toBe(kills+1);expect(s.raidKills).toBe(initialKills+n);expect(s.patrolRaids).toBe(prior+1);expect(s.mobs.some(m=>m.raid)).toBe(false);expect(h.gold-gold).toBeGreaterThanOrEqual(100+Math.min(15,prior+1)*5);
   expect(ops.read(s)).toEqual(s);const after=h.gold;ops.step(s,h);expect(s.patrolRaids).toBe(prior+1);expect(h.gold).toBe(after);
   for(const q of ops.path(s,ops.home))expect(ops.move(s,q)).toBe(true);
   expect(ops.read(s)).toEqual(s);return;
  }
  if(h.hp<flMaxHp(h)*.4&&h.pots>0)ops.potion(h);
  if(!flGridCombatReach(ops.grid(s),s.hero,m.p,1)){const q=ops.path(s,m.p,1,true)[0];if(q)expect(ops.move(s,q)).toBe(true);}
  const lastHp=m.hp;ops.step(s,h,m.id);expect(s.raidActive,JSON.stringify({live:live.length,lastHp,patrol:s.patrolRaids,kills:s.raidKills,hp:s.bastionHp,gold:h.gold,t})).toBe(true);
 }
 throw Error('natural raid did not finish via ability');
}
const fixture=()=>{const w=flReadRebirthWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8'),...a)!;return w;};
it('deadforest: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='deadforest';const s=structuredClone(active.regions.deadforest!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{home:DEAD_FOREST_MAP.home,bastion:DEAD_FOREST_MAP.objects[0].p,autoRepair:(s,h)=>df.flDfFortify(s,h,'autoRepair'),potion:df.flDfPotion,start:df.flDfStartRaid,move:df.flDfMove,path:df.flDfPath,grid:df.flDfGrid,step:(s,h,id)=>df.flDfStep(s,h,id,true,cycle),ability:df.flDfAbility,equip:df.flDfEquip,read:df.flReadDeadForest},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'deadforest',local:s,hero:h},'green',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.deadforest!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.deadforest!.raidActive).toBe(false);
});
it('crystal: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='crystal';const s=structuredClone(active.regions.crystal!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{home:CRYSTAL_MINES_MAP.home,bastion:CRYSTAL_MINES_MAP.objects[0].p,autoRepair:(s,h)=>cm.flCmFortify(s,h,'autoRepair'),potion:cm.flCmPotion,start:cm.flCmStartRaid,move:cm.flCmMove,path:cm.flCmPath,grid:cm.flCmGrid,step:(s,h,id)=>cm.flCmStep(s,h,id,true,cycle),ability:cm.flCmAbility,equip:cm.flCmEquip,read:cm.flReadCrystalMines},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'crystal',local:s,hero:h},'deadforest',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.crystal!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.crystal!.raidActive).toBe(false);
});
it('marsh: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='marsh';const s=structuredClone(active.regions.marsh!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{home:CURSED_MARSH_MAP.home,bastion:CURSED_MARSH_MAP.objects[0].p,autoRepair:(s,h)=>ma.flMarshFortify(s,h,'autoRepair'),potion:ma.flMarshPotion,start:ma.flMarshStartRaid,move:ma.flMarshMove,path:ma.flMarshPath,grid:ma.flMarshGrid,step:(s,h,id)=>ma.flMarshStep(s,h,id,cycle),ability:ma.flMarshAbility,equip:ma.flMarshEquip,read:ma.flReadCursedMarsh},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'marsh',local:s,hero:h},'crystal',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.marsh!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.marsh!.raidActive).toBe(false);
});
it('winter: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='winter';const s=structuredClone(active.regions.winter!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{home:FROST_MOUNTAINS_MAP.home,bastion:FROST_MOUNTAINS_MAP.objects[0].p,autoRepair:(s,h)=>wi.flFrostFortify(s,h,'autoRepair'),potion:wi.flFrostPotion,start:wi.flFrostStartRaid,move:wi.flFrostMove,path:wi.flFrostPath,grid:wi.flFrostGrid,step:(s,h,id)=>wi.flFrostStep(s,h,id,true,cycle),ability:wi.flFrostAbility,equip:wi.flFrostEquip,read:wi.flReadFrostMountains},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'winter',local:s,hero:h},'marsh',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.winter!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.winter!.raidActive).toBe(false);
});
it('fire: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='fire';const s=structuredClone(active.regions.fire!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{home:FIRE_LANDS_MAP.home,bastion:FIRE_LANDS_MAP.objects[0].p,autoRepair:(s,h)=>fi.flFireFortify(s,h,'autoRepair'),potion:fi.flFirePotion,start:fi.flFireStartRaid,move:fi.flFireMove,path:fi.flFirePath,grid:fi.flFireGrid,step:(s,h,id)=>fi.flFireStep(s,h,id,true,cycle),ability:fi.flFireAbility,equip:fi.flFireEquip,read:fi.flReadFireLands},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'fire',local:s,hero:h},'winter',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.fire!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.fire!.raidActive).toBe(false);
});
it('chaos: naturally defeat final patrol attacker with real ability, immediately read and travel',()=>{
 const w=fixture(),active=flRebirthActive(w);active.activeRegion='chaos';const s=structuredClone(active.regions.chaos!),h=structuredClone(active.hero),cycle=w.v===4?w.cycle:'0';
 fight(s,h,{multiEarly:true,home:CHAOS_LANDS_MAP.home,bastion:CHAOS_LANDS_MAP.objects[0].p,autoRepair:(s,h)=>ch.flChaosFortify(s,h,'autoRepair'),potion:ch.flChaosPotion,start:ch.flChaosStartRaid,move:ch.flChaosMove,path:ch.flChaosPath,grid:ch.flChaosGrid,step:(s,h,id)=>ch.flChaosStep(s,h,id,true,cycle),ability:ch.flChaosAbility,equip:ch.flChaosEquip,read:ch.flReadChaosLands},cycle);
 const out=flPrepareRebirthCandidate(w,w.revision,{region:'chaos',local:s,hero:h},'fire',...a);if(!out.ok)throw Error(out.reason);
 const r=flReadRebirthWorld(JSON.stringify(out.world),...a);expect(r).not.toBeNull();expect(flRebirthActive(r!).regions.chaos!.patrolRaids).toBe(s.patrolRaids);expect(flRebirthActive(r!).regions.chaos!.raidActive).toBe(false);
});
