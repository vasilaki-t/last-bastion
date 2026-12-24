import {expect,it} from 'vitest';
import {FL_WEAPONS,FL_GEAR,flBuy,flStep,newForgottenLands,type FlWeaponId,type FlGear} from '../src/forgottenLands';
import {flWeaponPreview,flGearPreview} from '../src/forgottenGearPreview';
import {flWeaponPhase} from '../src/forgottenCombatRules';
import {flLevel,flEffective} from '../src/forgottenLands';
import {flWeaponDisplay,flGearDisplay} from '../../debug-view/src/forgottenGearDisplay';

it('truthful hit and interval previews match Green strikes and the shared regional phase across the full weapon roster',()=>{
 const grid={width:50,height:50,walkable:({x,y}:{x:number;y:number})=>x>=0&&y>=0&&x<50&&y<50};
 for(const id of Object.keys(FL_WEAPONS) as FlWeaponId[])for(let lv=1;lv<=5;lv++)for(const speed of [0,1,5,10,14,30,100,1000000])for(const stat of [0,7,50,1000000])for(const tick of [0,4,9])for(const phase of [0,4]){
  const s=newForgottenLands();s.mobs=[s.mobs[0]];s.hero={x:27,y:20};s.mobs[0].p={x:28,y:20};s.mobs[0].hp=1e9;s.mobs[0].cd=3;s.owned=['sword',...id==='sword'?[]:[id]];s.slots[0]=id;s.weaponLevels[id]=lv;s.stats.attackSpeed=speed;s.stats[FL_WEAPONS[id].stat]=stat;s.stats.critDamage=13;s.xp=140;s.tick=tick;s.weaponCrit={sword:0,axe:0,hammer:0,staff:0,hook:0};s.weaponCrit[id]=phase;
  const copy=structuredClone(s),p=flWeaponPreview(s,id),expected=phase===4?p.fifth:p.normal;
  flStep(s);expect(s.mobs[0].hp).toBe(1e9-expected);expect(s.weaponCd[0]).toBe(p.interval);expect(s.mobs[0].heroCredit).toBe(true);
  flWeaponPhase(grid,copy.hero,copy,copy.mobs,FL_WEAPONS,tick+1,()=>flLevel(copy),stat=>flEffective(copy,stat),()=>flEffective(copy,'critDamage'),()=>flEffective(copy,'attackSpeed'),()=>{throw Error('unexpected death');});
  expect(copy.mobs[0].hp).toBe(1e9-expected);expect(copy.weaponCd[0]).toBe(p.interval);expect(copy.mobs[0].heroCredit).toBe(true);
  expect(p.nextNormal).toBe(lv<5?p.normal+4:null);
 }
});
it('cooldown is still recomputed only after actual kill increases attack speed',()=>{
 const s=newForgottenLands();s.quest=5;s.raidActive=true;s.hero={x:27,y:20};const m=s.mobs[0];m.kind='raider';m.raid=true;m.p={x:28,y:20};m.hp=1;s.mobs=[m];s.stats.attackSpeed=13;
 expect(flWeaponPreview(s,'sword').interval).toBe(2);flStep(s);
 expect(s.souls).toBe(1);expect(s.stats.attackSpeed).toBe(14);expect(s.weaponCd[0]).toBe(1);
});
it('gear purchase previews match actual purchases without mutating the original or duplicating owned effects',()=>{
 for(const id of Object.keys(FL_GEAR) as FlGear[])for(let i=0;i<=30;i++){const s=newForgottenLands();for(const stat of ['moveSpeed','armor','regen'] as const)s.stats[stat]=i;s.gold=1000;s.hero={x:22,y:19};const old=JSON.stringify(s);const p=flGearPreview(s,id);expect(JSON.stringify(s)).toBe(old);if(id==='boots'&&p.before.moveInterval===1){expect(flBuy(s,id)).toBe(false);expect(JSON.stringify(s)).toBe(old);expect(p.before).toEqual(p.after);continue;}expect(flBuy(s,id)).toBe(true);const q=flGearPreview(s,id);expect(q.before).toEqual(q.after);expect(q.before).toEqual(p.after);expect(flBuy(s,id)).toBe(false);}
});
it('both localized shop displays show real movement thresholds, roles, ownership, and max-level status',()=>{
 const s=newForgottenLands();const en=(_:string,e:string)=>e,ru=(r:string)=>r;
 expect(flGearDisplay(s,'boots',en)).toContain('405 ms → 405 ms · No speed gain yet');
 expect(flGearDisplay(s,'boots',ru)).toContain('Пока без ускорения');s.stats.moveSpeed=24;expect(flGearDisplay(s,'boots',en)).toContain('purchase unavailable');
 s.stats.moveSpeed=2;expect(flGearDisplay(s,'boots',en)).toContain('405 ms → 270 ms');s.weaponLevels.sword=5;
 expect(flWeaponDisplay(s,'sword',en).upgrade).toBe('Max level');expect(flWeaponDisplay(s,'sword',ru).status).toBe('Активно');
 expect(flWeaponDisplay(s,'axe',en).role).toContain('65%');expect(flWeaponDisplay(s,'hammer',en).role).toContain('Vulnerable');
 expect(flWeaponDisplay(s,'staff',en).status).toBe('Not owned');
});
