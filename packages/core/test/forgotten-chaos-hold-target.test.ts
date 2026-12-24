import {describe,it,expect} from 'vitest';
import fs from 'node:fs';
import {flReadChaosLands,flChaosStartRaid,flChaosHoldTargets,flChaosNextHoldTarget,flChaosStep,flChaosGrid,type FlChaosHero} from '../src/forgottenChaosLandsCombat';
import {flGridDistance as dist,flGridCombatReach} from '../src/forgottenRegionalCombat';
import {flWeaponReach} from '../src/forgottenLands';
const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8')).active;
const source=()=>({s:flReadChaosLands(raw.regions.chaos)!,h:structuredClone(raw.hero) as FlChaosHero});
describe('stationary Chaos target selection',()=>{
 it('real raid candidates cycle by distance then id, read-only selection and dead/unknown filtering',()=>{
  const {s,h}=source();expect(flChaosStartRaid(s)).toBe(true);const before=JSON.stringify({s,h});
  const candidates=flChaosHoldTargets(s,h);expect(candidates.length).toBeGreaterThan(2);
  const selected:string[]=[];let id:string|null=null;
  for(let i=0;i<candidates.length;i++){id=flChaosNextHoldTarget(s,h,id);expect(id).toBe(candidates[i].id);selected.push(id!);}
  expect(new Set(selected).size).toBe(candidates.length);expect(flChaosNextHoldTarget(s,h,id)).toBe(candidates[0].id);
  expect(JSON.stringify({s,h})).toBe(before);
  candidates[0].hp=0;expect(flChaosHoldTargets(s,h,candidates[0].id)).toEqual([]);
  expect(flChaosNextHoldTarget(s,h,candidates[0].id)).toBe(candidates[1].id);
  expect(flChaosHoldTargets(s,h,'unknown')).toEqual([]);
  h.slots=[null,null,null,null,null];expect(flChaosHoldTargets(s,h)).toEqual([]);
 });
 it('actual staff prefers farther selected target, sword legally falls back to nearby one, no movement',()=>{
  const {s,h}=source();expect(flChaosStartRaid(s)).toBe(true);h.slots=['staff','sword',null,null,null];h.weaponCd=[0,0,0,0,0];
  const list=flChaosHoldTargets(s,h),far=list.find(m=>dist(m.p,s.hero)>1)!,near=list.find(m=>dist(m.p,s.hero)===1)!;
  expect(far).toBeTruthy();expect(near).toBeTruthy();expect(flGridCombatReach(flChaosGrid(s),s.hero,far.p,flWeaponReach(h,'staff'))).toBe(true);expect(flGridCombatReach(flChaosGrid(s),s.hero,far.p,flWeaponReach(h,'sword'))).toBe(false);
  const pos={...s.hero},hpFar=far.hp,hpNear=near.hp;const auto=structuredClone({s,h});flChaosStep(s,h,far.id,true,'1');flChaosStep(auto.s,auto.h,undefined,true,'1');
  expect(s.hero).toEqual(pos);expect(far.hp).toBeLessThan(hpFar);expect(near.hp).toBeLessThan(hpNear);expect(auto.s.mobs.find(m=>m.id===far.id)!.hp).toBe(hpFar);
  expect(Object.hasOwn(s,'holdTarget')).toBe(false);expect(flReadChaosLands(s)).toEqual(s);
 });
 it('empty or blocked reach and boss arena use same grid as real attacks',()=>{
  const {s,h}=source();h.slots=['sword',null,null,null,null];const mob=s.mobs.find(m=>m.kind==='chaosGod')!;
  // Controlled attack-grid fixture only: force a live boss outside its arena and next to hero.
  s.completed=false;s.stage=4;s.kills.chaosGod=0;mob.hp=100;mob.p={x:s.hero.x,y:s.hero.y+1};
  expect(flChaosHoldTargets(s,h,mob.id)).toEqual([]);
  const regular=s.mobs.find(m=>m.kind==='riftHound')!;regular.hp=100;regular.p={x:0,y:0};expect(flChaosHoldTargets(s,h,regular.id)).toEqual([]);
 });
});
