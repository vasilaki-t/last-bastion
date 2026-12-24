import {readFileSync} from 'node:fs';
import {it,expect} from 'vitest';
import * as G from '../src/forgottenLands';
import * as DF from '../src/forgottenDeadForestCombat';
import * as CM from '../src/forgottenCrystalMinesCombat';
import * as M from '../src/forgottenCursedMarshCombat';
import * as W from '../src/forgottenFrostMountainsCombat';
import * as F from '../src/forgottenFireLandsCombat';
import * as K from '../src/forgottenChaosLandsCombat';
import {DEAD_FOREST_MAP} from '../src/forgottenDeadForestMap';
import {CRYSTAL_MINES_MAP} from '../src/forgottenCrystalMinesMap';
import {CURSED_MARSH_MAP} from '../src/forgottenCursedMarshMap';
import {FROST_MOUNTAINS_MAP} from '../src/forgottenFrostMountainsMap';
import {FIRE_LANDS_MAP} from '../src/forgottenFireLandsMap';
import {CHAOS_LANDS_MAP} from '../src/forgottenChaosLandsMap';
import {flReadChaosWorld,flRestoreChaosWorldGreen} from '../src/forgottenChaosWorld';
import {flReadRebirthWorld,flRebirthActive,flPreviewRebirth} from '../src/forgottenRebirthWorld';
import {flSpeedStatPreview} from '../src/forgottenGearPreview';
import {flCanSpendSpeedSoul,flSpeedRebirthCarry} from '../src/forgottenSpeedEconomy';
import {flWeaponCooldownTicks} from '../src/forgottenCombatRules';
import {flGridPath,flGridCombatReach} from '../src/forgottenRegionalCombat';
import {flSpeedStatPurchaseText,flGearDisplay} from '../../debug-view/src/forgottenGearDisplay';
const adapters=[DF.FL_DF_COMBAT_ADAPTER,CM.FL_CM_COMBAT_ADAPTER,M.FL_MARSH_COMBAT_ADAPTER,W.FL_FROST_COMBAT_ADAPTER,F.FL_FIRE_COMBAT_ADAPTER,K.FL_CHAOS_COMBAT_ADAPTER] as const;
const raw=readFileSync(new URL('fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8'),world=flReadChaosWorld(raw,...adapters)!;
const green=flRestoreChaosWorldGreen(world,...adapters)!;
const merchant=(m:any)=>m.objects.find((o:any)=>o.id.endsWith(':merchant')).p;
const region=(id:string,s:any,h:any,grid:any,move:any,spend:any,buy:any,step:any,defs:any,shop:G.FlPoint)=>({id,s,h,grid,move,spend,buy,step,defs,shop});
const rs=[
 region('green',green,green,(s:G.FlState)=>({width:G.FL_WIDTH,height:G.FL_HEIGHT,walkable:(p:G.FlPoint)=>G.flWalkable(p,s)}),G.flMove,(s:any,h:any,k:G.FlStat)=>G.flSpendSoul(s,k,true),(s:any,h:any,k:G.FlGear)=>G.flBuy(s,k),(s:any,h:any,id:string)=>G.flStep(s,id,undefined,true),G.FL_MOBS,G.FL_OBJECTS.find(o=>o.id==='merchant')!.p),
 region('deadforest',world.regions.deadforest,world.hero,DF.flDfGrid,DF.flDfMove,(s:any,h:any,k:G.FlStat)=>DF.flDfSpendSoul(h,k,true),DF.flDfBuy,(s:any,h:any,id:string)=>DF.flDfStep(s,h,id,true),DF.DF_MOBS,merchant(DEAD_FOREST_MAP)),
 region('crystal',world.regions.crystal,world.hero,CM.flCmGrid,CM.flCmMove,(s:any,h:any,k:G.FlStat)=>CM.flCmSpendSoul(h,k,true),CM.flCmBuy,(s:any,h:any,id:string)=>CM.flCmStep(s,h,id,true),CM.CM_MOBS,merchant(CRYSTAL_MINES_MAP)),
 region('marsh',world.regions.marsh,world.hero,M.flMarshGrid,M.flMarshMove,M.flMarshSpendSoul,M.flMarshBuy,(s:any,h:any,id:string)=>M.flMarshStep(s,h,id,'0'),M.MARSH_MOBS,merchant(CURSED_MARSH_MAP)),
 region('winter',world.regions.winter,world.hero,W.flFrostGrid,W.flFrostMove,(s:any,h:any,k:G.FlStat)=>W.flFrostSpendSoul(s,h,k,true),W.flFrostBuy,(s:any,h:any,id:string)=>W.flFrostStep(s,h,id,true),W.FROST_MOBS,merchant(FROST_MOUNTAINS_MAP)),
 region('fire',world.regions.fire,world.hero,F.flFireGrid,F.flFireMove,(s:any,h:any,k:G.FlStat)=>F.flFireSpendSoul(s,h,k,true),F.flFireBuy,(s:any,h:any,id:string)=>F.flFireStep(s,h,id,true),F.FIRE_MOBS,merchant(FIRE_LANDS_MAP)),
 region('chaos',world.regions.chaos,world.hero,K.flChaosGrid,K.flChaosMove,(s:any,h:any,k:G.FlStat)=>K.flChaosSpendSoul(s,h,k,true),K.flChaosBuy,(s:any,h:any,id:string)=>K.flChaosStep(s,h,id),K.CHAOS_MOBS,merchant(CHAOS_LANDS_MAP)),
];
const fmt=(ru:string,en:string)=>en;
function clone(r:typeof rs[number]){const s=structuredClone(r.s),h=r.id==='green'?s:structuredClone(r.h);return {s,h};}
for(const r of rs){
 it(r.id+' actual paid boundary guard and no-op bytes, current timing and carry match real engine',()=>{
  for(const [stat,values,limit] of [['moveSpeed',[0,5,6,23,24,27,28,31,32,100],32],['attackSpeed',[0,13,14,20,21,27,28,41,42,47,48,55,56,100],56]] as const)for(const raw of values){
   const {s,h}=clone(r);h.stats[stat]=raw;const before=JSON.stringify({s,h}),souls=h.souls;expect(souls).toBeGreaterThan(5);
   const q=flSpeedStatPreview(h,stat);expect(q.raw).toBe(raw);expect(q.effective).toBe(G.flEffective(h,stat));expect(q.canBuy).toBe(raw<limit);expect(q.carry).toBe(Math.min(stat==='moveSpeed'?8:12,Math.floor(raw/4)));
   const actual=()=>stat==='moveSpeed'?[G.flMoveInterval(h)]:Object.values(G.FL_WEAPONS).map(w=>flWeaponCooldownTicks(w.interval,G.flEffective(h,stat)));
   expect(q.intervals).toEqual(actual());expect(r.spend(s,h,stat)).toBe(raw<limit);
   if(raw>=limit){expect(JSON.stringify({s,h})).toBe(before);expect(flSpeedStatPurchaseText(h,stat,fmt)).toContain('Useful paid limit');}
   else {expect(h.stats[stat]).toBe(raw+1);expect(h.souls).toBe(souls-5);expect(q.nextIntervals).toEqual(actual());expect(q.nextCarry).toBe(flSpeedRebirthCarry(stat,raw+1));}
  }
 });
 it(r.id+' actual merchant boots at nonmax, free no-op blocked at max, other gear unchanged',()=>{
  for(const raw of [0,5,20,23,24,32,100]){
   const {s,h}=clone(r);h.stats.moveSpeed=raw;h.gear=h.gear.filter((g:G.FlGear)=>g!=='boots');
   for(const p of flGridPath(r.grid(s),s.hero,r.shop,2))expect(r.move(s,p)).toBe(true);
   const before=JSON.stringify({s,h}),gold=h.gold,interval=G.flMoveInterval(h);expect(gold).toBeGreaterThan(75);
   const bought=r.buy(s,h,'boots');expect(bought).toBe(interval>1);
   if(interval===1){expect(JSON.stringify({s,h})).toBe(before);expect(flGearDisplay(h,'boots',fmt)).toContain('purchase unavailable');}
   else {expect(h.gold).toBe(gold-75);expect(h.gear).toContain('boots');expect(h.stats.moveSpeed).toBe(raw);}
   const after=JSON.stringify({s,h});expect(r.buy(s,h,'boots')).toBe(false);expect(JSON.stringify({s,h})).toBe(after);
  }
  const {s,h}=clone(r);h.stats.moveSpeed=100;h.gear=h.gear.filter((g:G.FlGear)=>g!=='vest');for(const p of flGridPath(r.grid(s),s.hero,r.shop,2))expect(r.move(s,p)).toBe(true);
  const gold=h.gold;expect(r.buy(s,h,'vest')).toBe(true);expect(h.gold).toBe(gold-55);
 });
 it(r.id+' actual passive monster speed reward beyond paid cap still earned',()=>{
  const {s,h}=clone(r);h.stats.moveSpeed=100;h.weaponCd=[0,0,0,0,0];h.hp=G.flMaxHp(h);const g=r.grid(s);
  const m=s.mobs.find((a:any)=>r.defs[a.kind].stat==='moveSpeed'&&!a.raid);expect(m).toBeTruthy();
  const p={x:s.hero.x+1,y:s.hero.y};const target=[p,{x:s.hero.x-1,y:s.hero.y},{x:s.hero.x,y:s.hero.y+1},{x:s.hero.x,y:s.hero.y-1}].find(p=>flGridCombatReach(g,s.hero,p,1))!;
  expect(target).toBeTruthy();m.p=target;m.hp=1;m.cd=0;m.respawnAt=0;s.mobs=[m];s.raidActive=false;s.nextRaidAt=0;delete s.periodicRaid;
  r.step(s,h,m.id);expect(m.hp).toBe(0);expect(h.stats.moveSpeed).toBe(101);
 });
}
it('old raw values above paid cap parse unchanged; actual rebirth carry agrees at all boundary levels',()=>{
 for(const move of [23,24,27,28,31,32,100])for(const attack of [47,48,55,56,100]){
  const w=flReadRebirthWorld(raw,...adapters)!;const active=flRebirthActive(w);active.hero.stats.moveSpeed=move;active.hero.stats.attackSpeed=attack;
  const reread=flReadRebirthWorld(JSON.stringify(w),...adapters)!;expect(reread).not.toBeNull();expect(flRebirthActive(reread).hero.stats.moveSpeed).toBe(move);expect(flRebirthActive(reread).hero.stats.attackSpeed).toBe(attack);
  const preview=flPreviewRebirth(reread,'vigor',...adapters)!;expect(preview).not.toBeNull();
  expect(preview.stats.moveSpeed).toBe(flSpeedRebirthCarry('moveSpeed',move));expect(preview.stats.attackSpeed).toBe(flSpeedRebirthCarry('attackSpeed',attack));
 }
});
it('actual ordinary Green raid hero kill can increase raw attack speed beyond paid limit',()=>{
 const s=G.newForgottenLands();s.quest=5;s.raidActive=true;s.hero={x:27,y:20};s.stats.attackSpeed=56;
 const m=s.mobs[0];m.kind='raider';m.raid=true;m.p={x:28,y:20};m.hp=1;s.mobs=[m];
 G.flStep(s,m.id);expect(m.hp).toBe(0);expect(s.stats.attackSpeed).toBe(57);expect(s.souls).toBe(1);expect(flCanSpendSpeedSoul(s.stats,'attackSpeed')).toBe(false);const before=JSON.stringify(s);expect(G.flSpendSoul(s,'attackSpeed')).toBe(false);expect(JSON.stringify(s)).toBe(before);
});
