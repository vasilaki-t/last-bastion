import type {DifficultyDef} from './index';
/** All players face the same fixed progression; no live win-rate nudging.
 * Keep the three opening waves of each difficulty at their existing values. */
export const EXPEDITION_CURVE_PEAK:Record<string,readonly[number,number]> = {
 easy:[2.65,2.12],normal:[3.02,2.43],hard:[3.62,2.91],hell:[4.42,3.60],
};
export const EXPEDITION_SUPPORT_PEAK:Record<string,readonly[number,number]>={easy:[2.80,2.25],normal:[3.10,2.50],hard:[3.67,2.95],hell:[4.47,3.64]};
export const EXPEDITION_ROLES_PEAK:Record<string,readonly[number,number]>={easy:[3.08,2.46],normal:[3.25,2.62],hard:[3.59,2.89],hell:[4.47,3.64]};
export const EXPEDITION_GEAR_PEAK:Record<string,readonly[number,number]>={easy:[3.00,2.40],normal:[3.40,2.73],hard:[3.70,3.00],hell:[4.38,3.57]};
/** Regional Hell calibration applies only to new explicitly versioned solo runs.
 * Keep waves 1–3, the general peak table, other maps, group and legacy runs intact. */
export const EXPEDITION_HELL_REGIONAL_PEAK:Record<string,readonly[number,number]>={meadow:[4.29,3.43],swamp:[4.60,3.78]};
export function regionalHellCurve(route:string|undefined,difficulty:string){return difficulty==='hell'&&Object.hasOwn(EXPEDITION_HELL_REGIONAL_PEAK,route??'meadow');}
export const EXPEDITION_ROUTE_PRESSURE:Record<string,number>={meadow:1,winter:1.08,ash:1,swamp:.96,desert:.86,sunken:.96,crystal:1.04};
/** The frontier's restricted bridges change solo and party survival differently.
 * Only the sixth route with the current equipment revision uses these calibrated coefficients. Older peak tables retain the generic route factor. */
export const EXPEDITION_SUNKEN_SOLO_PRESSURE:Record<string,number>={easy:1.12,normal:1.04,hard:1.08,hell:1.00};
export const EXPEDITION_SUNKEN_GROUP_PRESSURE:Record<string,number>={easy:.92,normal:.94,hard:.96,hell:1.04};
/** Fixed authored late-wave regional pressure for new ordinary solo expeditions.
 * Calibrated on two independent full-roster seeds; no dependence on player wins.
 * Hell keeps its separately versioned table and the first three waves are unchanged. */
export const EXPEDITION_REGIONAL_SOLO_FACTORS:Record<string,Readonly<Record<string,number>>>={
 easy:{swamp:1.27,desert:1.13,winter:1.07},
 normal:{swamp:1.14,desert:1.10,winter:1.08,sunken:1.05},
 hard:{swamp:1.14,winter:1.08},
};
export function regionalSoloFactor(route:string|undefined,difficulty:string):number|undefined{
 const key=route??'meadow',table=Object.hasOwn(EXPEDITION_REGIONAL_SOLO_FACTORS,difficulty)?EXPEDITION_REGIONAL_SOLO_FACTORS[difficulty]:undefined;if(!table||!Object.hasOwn(table,key))return;const factor=table[key];
 const base=key==='sunken'?EXPEDITION_SUNKEN_SOLO_PRESSURE[difficulty]:EXPEDITION_ROUTE_PRESSURE[key];
 return (base??1)*factor;
}
/** Hell solo uses independent fixed late-wave regional coefficients. Swamp retains
 * the established v15 peak instead of recalibrating an already suitable map. */
export const EXPEDITION_HELL_SOLO_FACTORS:Readonly<Record<string,number>>={meadow:.91,winter:.98,ash:.97,desert:.985,sunken:.97};
export function hellSoloFactor(route:string|undefined):number|undefined{
 const key=route??'meadow';if(!Object.hasOwn(EXPEDITION_HELL_SOLO_FACTORS,key))return;
 const base=key==='sunken'?EXPEDITION_SUNKEN_SOLO_PRESSURE.hell:EXPEDITION_ROUTE_PRESSURE[key];
 return (base??1)*EXPEDITION_HELL_SOLO_FACTORS[key];
}
/** Hero kit revision v21 retains waves 1–3 and fixed difficulty targets. */
export function heroBalanceSoloFactor(route:string|undefined,difficulty:string):number|undefined{
 const old=difficulty==='hell'?hellSoloFactor(route):regionalSoloFactor(route,difficulty);
 const factor=old??(route==='sunken'?EXPEDITION_SUNKEN_SOLO_PRESSURE[difficulty]:EXPEDITION_ROUTE_PRESSURE[route??'meadow'])??1;
 return factor*({easy:1.12,normal:1.04,hard:1.05,hell:1.028}[difficulty]??1);
}
/** Versioned regional correction from three six-region full-roster audits.
 * Fixed before the battle, not adjusted using player behavior or win history. */
export const EXPEDITION_REGION_V25:Readonly<Record<string,Readonly<Record<string,number>>>>={
 easy:{meadow:1.025,winter:1.04,ash:1.045,swamp:.97,desert:1,sunken:.98,crystal:1.09},
 normal:{meadow:1.035,winter:1,ash:1.015,swamp:1.06,desert:1.025,sunken:1,crystal:1.19},
 hard:{meadow:.96,winter:.97,ash:.975,swamp:1.035,desert:1.04,sunken:1,crystal:1.115},
 hell:{meadow:.98,winter:.95,ash:.95,swamp:1.015,desert:.985,sunken:1.015,crystal:1.02},
};
export function regionalV25Factor(route:string|undefined,difficulty:string):number|undefined{
 const old=heroBalanceSoloFactor(route,difficulty);return old===undefined?undefined:old*(EXPEDITION_REGION_V25[difficulty]?.[route??'meadow']??1);
}
/** Keep all other tiers unchanged; calibrate the hard plateau by region. */
export const EXPEDITION_HARD_V27:Readonly<Record<string,number>>={meadow:1.015,winter:.98,ash:1.025,swamp:1.02,desert:1.04,sunken:1.015,crystal:1};
export function regionalV27Factor(route:string|undefined,difficulty:string):number|undefined{
 const old=regionalV25Factor(route,difficulty);return old===undefined?undefined:old*(difficulty==='hard'?(EXPEDITION_HARD_V27[route??'meadow']??1):1);
}
export function expeditionCurvePressure(base:DifficultyDef,difficulty:string,wave:number,route?:string,support=false,roles=false,gear=false,override?:number,regionalHell=false){
 const peak=regionalHell&&gear&&regionalHellCurve(route,difficulty)?EXPEDITION_HELL_REGIONAL_PEAK[route??'meadow']:(gear?EXPEDITION_GEAR_PEAK:roles?EXPEDITION_ROLES_PEAK:support?EXPEDITION_SUPPORT_PEAK:EXPEDITION_CURVE_PEAK)[difficulty];if(!peak)return {enemyHp:base.enemyHp,enemyDmg:base.enemyDmg};
 const factor=override??(route==='sunken'&&gear?EXPEDITION_SUNKEN_SOLO_PRESSURE[difficulty]:EXPEDITION_ROUTE_PRESSURE[route??'meadow'])??1,k=Math.min(1,Math.max(0,(wave-3)/7));
 const peakHp=Math.max(base.enemyHp,peak[0]*factor),peakDmg=Math.max(base.enemyDmg,peak[1]*factor);
 return {enemyHp:base.enemyHp+(peakHp-base.enemyHp)*k,enemyDmg:base.enemyDmg+(peakDmg-base.enemyDmg)*k};
}
/** Fixed group-only late-wave multipliers (HP, damage). Separate from
 * the solo curve: the shared repair economy and party abilities change survival.
 * Three-member groups use an independently tested profile. No adaptive nudging. */
export const EXPEDITION_GROUP_PEAK:Record<string,readonly [readonly[number,number],readonly[number,number],readonly[number,number]]>={
 easy:[[1.10,1.08],[1.10,1.08],[1.20,1.15]],
 normal:[[1.10,1.08],[1.25,1.18],[1.30,1.22]],
 hard:[[1.13,1.12],[1.28,1.24],[1.30,1.25]],
 hell:[[1.12,1.12],[1.19,1.17],[1.50,1.35]],
};
export function expeditionGroupFactors(difficulty:string,players:number,wave:number):{hp:number;damage:number}{
 const peak=Number.isInteger(players)&&players>=2&&players<=4?EXPEDITION_GROUP_PEAK[difficulty]?.[players-2]:undefined;
 if(!peak)return {hp:1,damage:1};
 const k=Math.min(1,Math.max(0,(wave-3)/7));
 return {hp:1+(peak[0]-1)*k,damage:1+(peak[1]-1)*k};
}
export function expeditionGroupPressure(base:DifficultyDef,difficulty:string,wave:number,route:string|undefined,players:number,support=false,roles=false,gear=false){
 const p=expeditionCurvePressure(base,difficulty,wave,route,support,roles,gear,route==='sunken'&&gear&&Number.isInteger(players)&&players>=2&&players<=4?EXPEDITION_SUNKEN_GROUP_PRESSURE[difficulty]:undefined),f=expeditionGroupFactors(difficulty,players,wave);
 return {enemyHp:p.enemyHp*f.hp,enemyDmg:p.enemyDmg*f.damage};
}
/** Successive awakenings rise in pressure rather than opening with four
 * equally over-scaled bosses. The order is chosen by the player, not the hero. */
export const EXPEDITION_FINAL_STAGES=[{hp:.62,damage:.68},{hp:.83,damage:.85},{hp:1,damage:1},{hp:1.18,damage:1.13}] as const;
export const EXPEDITION_FINAL_BASTION_DAMAGE=.72;

// Alchemist-specific fixed late-wave pressure for new solo records only.
// The first 3 waves and Hell remain identical to the previous version.
export function alchemistSoloPressure(p:{enemyHp:number;enemyDmg:number},difficulty:string,wave:number){
 const peak=(difficulty==='easy'||difficulty==='hard') ? .025 : difficulty==='normal' ? .06 : 0;
 const k=1+peak*Math.min(1,Math.max(0,(wave-3)/7));
 return {enemyHp:p.enemyHp*k,enemyDmg:p.enemyDmg*k};
}
// A new hero has a fixed solo curve from the first release. It is not
// adaptive and never changes the established roster or multiplayer pressure.
export function sairaSoloPressure(p:{enemyHp:number;enemyDmg:number},difficulty:string,wave:number){
 const peak=difficulty==='easy' ? -.02 : difficulty==='normal' ? .025 : difficulty==='hard' ? -.005 : difficulty==='hell' ? .025 : 0;
 const k=1+peak*Math.min(1,Math.max(0,(wave-3)/7));
 return {enemyHp:p.enemyHp*k,enemyDmg:p.enemyDmg*k};
}
// The longer curved approaches make some kits naturally stronger or weaker
// in this specific region. Fixed late-wave adjustments only for new Crystal
// Pass solo rules, never based on the player's current performance.
export const CRYSTAL_HERO_FACTORS:Readonly<Record<string,number>>={
 chronist:.90,niva:.90,sokol:.90,archer:.94,huntress:.94,assassin:.97,berserk:.97,vera:.97,
 shaman:1.04,stoneguard:1.04,druid:1.04,necromancer:1.04,
};
export function crystalHeroPressure(p:{enemyHp:number;enemyDmg:number},hero:string,wave:number){
 const k=1+((CRYSTAL_HERO_FACTORS[hero]??1)-1)*Math.min(1,Math.max(0,(wave-3)/7));
 return {enemyHp:p.enemyHp*k,enemyDmg:p.enemyDmg*k};
}

// Dragon rider's new fixed solo kit is stronger at lower tiers. These small
// late-wave coefficients keep difficulty distinctions without adaptive RNG.
export function leraSoloPressure(p:{enemyHp:number;enemyDmg:number},difficulty:string,wave:number){
 const peak=difficulty==='easy'?.03:difficulty==='normal'?.05:0;
 const k=1+peak*Math.min(1,Math.max(0,(wave-3)/7));
 return {enemyHp:p.enemyHp*k,enemyDmg:p.enemyDmg*k};
}
