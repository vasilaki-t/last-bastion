import fs from 'node:fs';
import {describe,it,expect} from 'vitest';
import {createEastwoodCaravan,eastwoodAvailable,type EastwoodAction,type EastwoodBranch,type EastwoodEnding} from '../src/forgottenEastwoodCaravan';
import {flPath,flMove,flDistance,flWalkable,flUpgradeWeapon,flSpecializeStaff,readForgottenLands,newForgottenLands,FL_WEAPONS,type FlState} from '../src/forgottenLands';
const original=()=>readForgottenLands(fs.readFileSync(new URL('./fixtures/natural-green-complete-v1.json',import.meta.url),'utf8'))!;
function atScout(){const s=original();for(const p of flPath(s,s.hero,{x:24,y:20},1))expect(flMove(s,p)).toBe(true);return s;}
function runPath(o:FlState,branch:EastwoodBranch,ending:EastwoodEnding,close=true){
 const run=createEastwoodCaravan(o)!;let s=run.snapshot();const visited=new Set<string>();let actions=0,combatTicks=0;
 for(let i=0;i<1000&&s.status==='playing';i++){
  visited.add(s.phase);let action:EastwoodAction|undefined;
  if(s.phase==='choice'&&s.ready)action={kind:'branch',branch};
  else if(s.phase==='finalChoice'&&s.ready)action={kind:'finish',ending};
  else if(s.ready&&s.clearance&&['oreWinch','wood','cache','lever'].includes(s.phase))action={kind:'interact'};
  else if(s.hp<s.maxHp*.4&&s.pots)action={kind:'potion'};
  else if(s.actors.some(m=>flDistance(m.p,s.hero)<=3)&&s.abilityUnlocked&&!s.abilityCd)action={kind:'ability'};
  else if(s.moveReady){const m=s.actors.slice().sort((a,b)=>flDistance(a.p,s.cart)-flDistance(b.p,s.cart))[0];const p=run.path(m?m.p:s.phase==='oreWinch'?s.goal:s.cart,close||!m?1:Math.max(...s.slots.map(k=>FL_WEAPONS[k].range)))[0];if(p)action={kind:'move',dx:p.x-s.hero.x,dy:p.y-s.hero.y};}
  if(action)actions++;if(s.actors.length)combatTicks++;
  const next=run.step(action);if(s.phase==='oreWinch'&&!next.winchRepaired)expect(next.cart).toEqual({x:51,y:9});if(s.phase==='oreWinch'&&next.winchRepaired){expect(action?.kind).toBe('interact');expect(flDistance(s.hero,{x:55,y:7})).toBeLessThanOrEqual(1);expect(s.actors).toHaveLength(0);}expect(flDistance(s.cart,next.cart)).toBeLessThanOrEqual(1);expect(flWalkable(next.hero,o)).toBe(true);expect(flWalkable(next.cart,o)).toBe(true);
  expect(new Set(next.actors.map(m=>m.p.x+':'+m.p.y)).size).toBe(next.actors.length);
  for(const m of next.actors){expect(flWalkable(m.p,o)).toBe(true);expect(flDistance(m.p,next.cart)).toBeGreaterThan(0);}
  s=next;
 }
 return {s,visited,actions,combatTicks,run};
}
describe('isolated Eastwood caravan',()=>{
 it('requires actual completed Green, defeated King, no raid and visit to Scout',()=>{
  expect(eastwoodAvailable(newForgottenLands())).toBe(false);expect(createEastwoodCaravan(original())).toBeNull();const s=atScout();expect(eastwoodAvailable(s)).toBe(true);s.raidActive=true;expect(createEastwoodCaravan(s)).toBeNull();s.raidActive=false;s.mobs=s.mobs.filter(m=>m.id!=='king');expect(createEastwoodCaravan(s)).toBeNull();
 });
 for(const b of ['ore','refuge'] as const)for(const e of ['return','aid'] as const)it('real finite route '+b+' / '+e+' leaves host unchanged',()=>{
  const o=atScout(),before=JSON.stringify(o);const {s,visited,actions,combatTicks,run}=runPath(o,b,e);
  expect(s.status).toBe('won');expect(s.encounter).toBe(3);expect(s.cart).toEqual(e==='return'?{x:24,y:20}:{x:49,y:21});
  expect([...visited]).toEqual(['spring','choice',...(b==='ore'?['oreBridge','oreWinch','ore']:['refuge','wood']),'cache','lever','finalChoice',e]);expect(s.winchRepaired).toBe(b==='ore');expect(combatTicks).toBeGreaterThan(30);expect(actions).toBeGreaterThan(50);expect(s.cartHp).toBeLessThan(s.cartMax);expect(s.hp).toBeGreaterThan(0);
  expect(run.step({kind:'interact'})).toEqual(s);expect(JSON.stringify(o)).toBe(before);
 });
 it('remote actions, invalid displacements and stale snapshots cannot skip route, abandon is inert and fresh retry starts anew',()=>{
  const o=atScout(),before=JSON.stringify(o),r=createEastwoodCaravan(o)!;const old=r.snapshot();old.cart.x=55;old.hero.x=55;old.actors.length=0;
  let s=r.step({kind:'branch',branch:'ore'});expect(s.phase).toBe('spring');expect(s.branch).toBeNull();s=r.step({kind:'finish',ending:'aid'});expect(s.ending).toBeNull();
  const beforePoint=s.hero;s=r.step({kind:'move',dx:30,dy:0});expect(s.hero).toEqual(beforePoint);s=r.step({kind:'interact'});expect(s.phase).toBe('spring');
  for(let i=0;i<100;i++)s=r.step();expect(s.phase).toBe('spring');expect(s.nearCart).toBe(false);
  s=r.step({kind:'abandon'});expect(s.status).toBe('abandoned');expect(r.step({kind:'potion'})).toEqual(s);expect(createEastwoodCaravan(o)!.snapshot()).toEqual(createEastwoodCaravan(o)!.snapshot());expect(JSON.stringify(o)).toBe(before);
 });
 it('dash uses real 12-tick cooldown and cannot reuse before it expires',()=>{const o=atScout(),r=createEastwoodCaravan(o)!;const a=r.snapshot();const p=r.step({kind:'dash',dx:1,dy:0});expect(flDistance(a.hero,p.hero)).toBe(2);expect(p.dodgeCd).toBe(11);const blocked=r.step({kind:'dash',dx:1,dy:0});expect(blocked.hero).toEqual(p.hero);expect(blocked.dodgeCd).toBe(10);});
 it('poor distant defense can lose the real cart, no payout or host loss, retry possible',()=>{
  const o=atScout(),before=JSON.stringify(o),r=runPath(o,'ore','return',false);expect(r.s.status).toBe('lost');expect(r.s.cartHp).toBe(0);expect(JSON.stringify(o)).toBe(before);expect(createEastwoodCaravan(o)!.snapshot().cartHp).toBe(180);
 });
});
import {FL_DF_COMBAT_ADAPTER} from '../src/forgottenDeadForestCombat';
import {FL_CM_COMBAT_ADAPTER} from '../src/forgottenCrystalMinesCombat';
import {FL_MARSH_COMBAT_ADAPTER} from '../src/forgottenCursedMarshCombat';
import {FL_FROST_COMBAT_ADAPTER} from '../src/forgottenFrostMountainsCombat';
import {FL_FIRE_COMBAT_ADAPTER} from '../src/forgottenFireLandsCombat';
import {FL_CHAOS_COMBAT_ADAPTER} from '../src/forgottenChaosLandsCombat';
import {flReadChaosWorld,flRestoreChaosWorldGreen} from '../src/forgottenChaosWorld';
it('returning natural five-weapon adventurer also traverses the real route, no power or save leakage',()=>{
 const adapters=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
 const world=flReadChaosWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8'),...adapters)!;
 const o=flRestoreChaosWorldGreen(world,...adapters)!;for(const p of flPath(o,o.hero,{x:24,y:20},1))expect(flMove(o,p)).toBe(true);
 const before=JSON.stringify(o);for(const b of ['ore','refuge'] as const){const r=runPath(o,b,'return');expect(r.s.status).toBe('won');expect(r.s.encounter).toBe(3);expect(r.actions).toBeGreaterThan(60);expect(JSON.stringify(o)).toBe(before);}
});
it('private capped cart run ignores earned rank5 focus/reach, original ranked staff and world untouched',()=>{
 const adapters=[FL_DF_COMBAT_ADAPTER,FL_CM_COMBAT_ADAPTER,FL_MARSH_COMBAT_ADAPTER,FL_FROST_COMBAT_ADAPTER,FL_FIRE_COMBAT_ADAPTER,FL_CHAOS_COMBAT_ADAPTER] as const;
 const world=flReadChaosWorld(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v3.json',import.meta.url),'utf8'),...adapters)!;
 const o=flRestoreChaosWorldGreen(world,...adapters)!;for(const p of flPath(o,o.hero,{x:27,y:17},1))expect(flMove(o,p)).toBe(true);
 const crystals=o.crystals;while(o.weaponLevels.staff<5)expect(flUpgradeWeapon(o,'staff')).toBe(true);
 expect(crystals-o.crystals).toBe(40);const heroes=['neutral','focus','reach'].map(mode=>{const h=structuredClone(o);if(mode!=='neutral')expect(flSpecializeStaff(h,mode as 'focus'|'reach')).toBe(true);for(const p of flPath(h,h.hero,{x:24,y:20},1))expect(flMove(h,p)).toBe(true);return h;});
 const originals=JSON.stringify(heroes),results=heroes.map(h=>runPath(h,'ore','return'));
 expect(results.every(r=>r.s.status==='won')).toBe(true);expect(results[1].s).toEqual(results[0].s);expect(results[2].s).toEqual(results[0].s);expect(JSON.stringify(heroes)).toBe(originals);
});
