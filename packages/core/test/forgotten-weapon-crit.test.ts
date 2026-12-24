import {expect,it} from 'vitest';
import {FL_WEAPONS,flAbility,flEquip,flStep,flLevel,newForgottenLands,readForgottenLands,serializeForgottenLands,type FlWeaponId} from '../src/forgottenLands';
import {flMigrateGreenSave,flReadGreenWorldSave,flRestoreGreenState} from '../src/forgottenWorldSave';
import {flWeaponPhase,flWeaponCritValid} from '../src/forgottenCombatRules';
const ids=Object.keys(FL_WEAPONS) as FlWeaponId[];
const zero={sword:0,axe:0,hammer:0,staff:0,hook:0};
it('Green and shared regional phase each crit exactly 20 of 100 actual attacks across all weapons, tick offsets and cooldowns',()=>{
 for(const id of ids)for(const tick of [0,1,2,3,4,127])for(const speed of [0,7,14,100]){
  const s=newForgottenLands();s.hero={x:27,y:20};const mob=s.mobs[0];s.mobs=[mob];mob.p={x:28,y:20};mob.home={...mob.p};mob.hp=1e9;s.owned=['sword',...id==='sword'?[]:[id]];s.slots[0]=id;s.stats.critDamage=20;s.stats.regen=100;s.stats.armor=1000;s.stats.attackSpeed=speed;s.tick=tick;
  const other=structuredClone(s),grid={width:58,height:34,walkable:()=>true};
  const normal=FL_WEAPONS[id].power+flLevel(s);let hits=0,crits=0;
  while(hits<100){
   const before=mob.hp;flStep(s,mob.id);const damage=before-mob.hp;
   other.weaponCd[0]=Math.max(0,other.weaponCd[0]-1);
   flWeaponPhase(grid,other.hero,other,other.mobs,FL_WEAPONS,s.tick,()=>1,()=>0,()=>20,()=>speed,()=>{throw Error('unexpected death')},mob.id);
   expect(other.mobs[0].hp).toBe(mob.hp);expect(other.weaponCrit).toEqual(s.weaponCrit);
   if(damage>0){hits++;if(damage>normal)crits++;expect(damage).toBe(normal+(hits%5===0?15:0));}
  }
  expect(crits).toBe(20);expect(s.weaponCrit).toEqual(zero);
 }
});
it('old absent counters remain valid, first real weapon attack initializes them, misses/ability/equip do not advance',()=>{
 const s=newForgottenLands();expect(s.weaponCrit).toBeUndefined();expect(readForgottenLands(serializeForgottenLands(s))).toEqual(s);
 const m=s.mobs[0];s.hero={x:27,y:20};m.p={x:28,y:20};s.mobs.forEach(q=>{if(q!==m)q.hp=0});s.stats.critDamage=20;
 flStep(s,m.id);expect(s.weaponCrit).toEqual({...zero,sword:1});
 s.owned.push('axe');expect(flEquip(s,0,'axe')).toBe(true);expect(s.weaponCrit).toEqual({...zero,sword:1});s.shards=1;expect(flAbility(s)).toBe(true);expect(s.weaponCrit).toEqual({...zero,sword:1});
 flStep(s);expect(s.weaponCrit).toEqual({...zero,sword:1});
 // An unmodified naturally shaped local save can carry the field without local duplication.
 const persisted=newForgottenLands();persisted.weaponCrit={...zero,sword:4};const w=flMigrateGreenSave(serializeForgottenLands(persisted))!;
 expect(w.hero.weaponCrit).toEqual(persisted.weaponCrit);expect(Object.hasOwn(w.regions.green,'weaponCrit')).toBe(false);
 expect(flReadGreenWorldSave(JSON.stringify(w))).toEqual(w);expect(flRestoreGreenState(w)).toEqual(persisted);
 for(const malformed of [null,[],{}, {...zero,sword:5},{...zero,hook:-1},{...zero,axe:.5},{...zero,staff:'4'},{...zero,extra:0}]){
  expect(flWeaponCritValid(malformed,FL_WEAPONS)).toBe(false);expect(readForgottenLands(JSON.stringify({...persisted,weaponCrit:malformed}))).toBeNull();
 }
 expect(flReadGreenWorldSave(JSON.stringify({...w,regions:{green:{...w.regions.green,weaponCrit:zero}}}))).toBeNull();
});
