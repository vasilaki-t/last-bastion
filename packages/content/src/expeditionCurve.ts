import type {DifficultyDef} from './index';
/** All players face the same fixed progression; no live win-rate nudging.
 * Keep the three opening waves of each difficulty at their existing values. */
export const EXPEDITION_CURVE_PEAK:Record<string,readonly[number,number]> = {
 easy:[2.65,2.12],normal:[3.02,2.43],hard:[3.62,2.91],hell:[4.42,3.60],
};
export const EXPEDITION_SUPPORT_PEAK:Record<string,readonly[number,number]>={easy:[2.80,2.25],normal:[3.10,2.50],hard:[3.67,2.95],hell:[4.47,3.64]};
export const EXPEDITION_ROLES_PEAK:Record<string,readonly[number,number]>={easy:[3.08,2.46],normal:[3.25,2.62],hard:[3.59,2.89],hell:[4.47,3.64]};
export const EXPEDITION_GEAR_PEAK:Record<string,readonly[number,number]>={easy:[3.00,2.40],normal:[3.40,2.73],hard:[3.70,3.00],hell:[4.38,3.57]};
export const EXPEDITION_ROUTE_PRESSURE:Record<string,number>={meadow:1,winter:1.08,ash:1,swamp:.96,desert:.86};
export function expeditionCurvePressure(base:DifficultyDef,difficulty:string,wave:number,route?:string,support=false,roles=false,gear=false){
 const peak=(gear?EXPEDITION_GEAR_PEAK:roles?EXPEDITION_ROLES_PEAK:support?EXPEDITION_SUPPORT_PEAK:EXPEDITION_CURVE_PEAK)[difficulty];if(!peak)return {enemyHp:base.enemyHp,enemyDmg:base.enemyDmg};
 const factor=EXPEDITION_ROUTE_PRESSURE[route??'meadow']??1,k=Math.min(1,Math.max(0,(wave-3)/7));
 const peakHp=Math.max(base.enemyHp,peak[0]*factor),peakDmg=Math.max(base.enemyDmg,peak[1]*factor);
 return {enemyHp:base.enemyHp+(peakHp-base.enemyHp)*k,enemyDmg:base.enemyDmg+(peakDmg-base.enemyDmg)*k};
}
/** Successive awakenings rise in pressure rather than opening with four
 * equally over-scaled bosses. The order is chosen by the player, not the hero. */
export const EXPEDITION_FINAL_STAGES=[{hp:.62,damage:.68},{hp:.83,damage:.85},{hp:1,damage:1},{hp:1.18,damage:1.13}] as const;
export const EXPEDITION_FINAL_BASTION_DAMAGE=.72;
