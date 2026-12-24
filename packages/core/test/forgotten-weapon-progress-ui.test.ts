import {describe,it,expect} from 'vitest';
import {newForgottenLands,FL_WEAPONS} from '../src/forgottenLands';
import {flWeaponDisplay,flWeaponProgress} from '../../debug-view/src/forgottenGearDisplay';
import {flWeaponPreview} from '../src/forgottenGearPreview';
import {flRebirthCombatFactors} from '../src/forgottenRebirthCombat';
const en=(_ru:string,en:string)=>en,ru=(ru:string)=>ru;
describe('actual weapon progress display (no mutations)',()=>{
 it('legacy absent phase defaults to 0, no field is added',()=>{
  const s=newForgottenLands();delete s.weaponCrit;const before=JSON.stringify(s);
  const d=flWeaponProgress(Object.freeze(s),'sword',en);expect(d.phase).toBe(0);expect(d.charged).toBe(false);expect(d.text).toContain('Crit damage bonus: 0');expect(JSON.stringify(s)).toBe(before);
 });
 it('actual fourth-hit charge and slot cooldown are independent; unequip retains phase',()=>{
  const s=newForgottenLands();s.stats.critDamage=3;s.weaponCrit=Object.fromEntries(Object.keys(FL_WEAPONS).map(k=>[k,k==='sword'?4:0])) as NonNullable<typeof s.weaponCrit>;s.weaponCd[0]=2;
  const before=JSON.stringify(s),d=flWeaponProgress(s,'sword',ru);expect(d.charged).toBe(true);expect(d.phase).toBe(4);expect(d.cd).toBe(2);expect(d.text).toContain('Следующий удар усилен');expect(d.text).toContain('0.27');expect(flWeaponDisplay(s,'sword',en).progressHtml).toContain('data-weapon-phase="4"');expect(JSON.stringify(s)).toBe(before);
  const changed={...s,slots:[null,'sword',null,null,null] as typeof s.slots,weaponCd:[0,3,0,0,0]};expect(flWeaponProgress(changed,'sword',en)).toMatchObject({phase:4,slot:1,cd:3,charged:true});
  const unequipped={...s,slots:[null,null,null,null,null] as typeof s.slots};expect(flWeaponProgress(unequipped,'sword',en)).toMatchObject({phase:4,slot:-1,cd:null,charged:true});
 });
 it('cycle damage and next upgrade are actual multipliers; no fake charge on zero bonus',()=>{
  const s=newForgottenLands();s.stats.physical=12;s.stats.critDamage=4;const p=flWeaponPreview(s,'sword'),f=flRebirthCombatFactors('1').hero;
  const d=flWeaponDisplay(s,'sword',en,'1');expect(d.detail).toContain((p.normal*f).toFixed(2));expect(d.detail).toContain((p.fifth*f).toFixed(2));expect(d.upgrade).toContain((p.nextNormal!*f).toFixed(2));
  s.stats.critDamage=0;s.weaponCrit=Object.fromEntries(Object.keys(FL_WEAPONS).map(k=>[k,4])) as NonNullable<typeof s.weaponCrit>;expect(flWeaponProgress(s,'sword',en).charged).toBe(false);expect(flWeaponDisplay(s,'axe',en).progressHtml).toBe('');
 });
});
