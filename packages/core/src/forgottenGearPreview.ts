import {flStaffPowerFactor,flStaffRange} from './forgottenStaffSpecialization';
import {flWeaponHitPower,flWeaponCooldownTicks} from './forgottenCombatRules';
import {FL_WEAPONS,flEffective,flLevel,flMoveInterval,type FlState,type FlGear,type FlWeaponId} from './forgottenLands';
type GearHero=Pick<FlState,'gear'|'stats'|'xp'|'weaponLevels'|'staffSpecialization'>;
/** Current per-hit damage (not promised DPS): actual cooldown is recomputed after a kill. */
export function flWeaponPreview(s:GearHero,id:FlWeaponId){
 const w=FL_WEAPONS[id],level=s.weaponLevels[id],effective=flEffective(s,w.stat),heroLevel=flLevel(s),crit=flEffective(s,'critDamage');
 const mult=flStaffPowerFactor(id,level,s.staffSpecialization);
 return {normal:flWeaponHitPower(w.power,level,effective,heroLevel,crit,1,mult),fifth:flWeaponHitPower(w.power,level,effective,heroLevel,crit,5,mult),interval:flWeaponCooldownTicks(w.interval,flEffective(s,'attackSpeed')),range:flStaffRange(id,level,s.staffSpecialization,w.range),nextNormal:level<5?flWeaponHitPower(w.power,level+1,effective,heroLevel,crit,1):null};
}
export function flGearPreview(s:GearHero,id:FlGear){
 const next=s.gear.includes(id)?s:{...s,gear:[...s.gear,id]};
 const measure=(x:GearHero)=>({moveInterval:flMoveInterval(x),hit12:Math.max(1,12/(1+flEffective(x,'armor')/12)),regenPer3:flEffective(x,'regen')*.35});
 return {before:measure(s),after:measure(next)};
}
