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

import {flCanSpendSpeedSoul,flSpeedRebirthCarry,FL_SPEED_SOUL_CAP,FL_SPEED_REBIRTH_CAP,type FlSpeedStat} from './forgottenSpeedEconomy';
/** All five actual weapon intervals, not only currently equipped. A paid rank may
 * widen later gear choices or rebirth carry even if this immediate tick is unchanged. */
export function flSpeedStatPreview(s:Pick<FlState,'stats'|'gear'>,stat:FlSpeedStat){
 const raw=s.stats[stat],effective=flEffective(s,stat),canBuy=flCanSpendSpeedSoul(s.stats,stat);
 const next=canBuy?{...s,stats:{...s.stats,[stat]:raw+1}}:s;
 const nextEffective=flEffective(next,stat);
 const measure=(x:Pick<FlState,'stats'|'gear'>)=>stat==='moveSpeed'?[flMoveInterval(x)]:Object.values(FL_WEAPONS).map(w=>flWeaponCooldownTicks(w.interval,flEffective(x,'attackSpeed')));
 const intervals=measure(s),nextIntervals=measure(next);
 return {raw,effective,canBuy,paidLimit:FL_SPEED_SOUL_CAP[stat],intervals,nextIntervals,carry:flSpeedRebirthCarry(stat,raw),nextCarry:flSpeedRebirthCarry(stat,next.stats[stat]),carryCap:FL_SPEED_REBIRTH_CAP[stat],nextEffective};
}
