/** Paid speed ranks stop only after all current gameplay and rebirth carry benefits
 * are exhausted. Earned monster/quest stats and imported old raw values remain untouched. */
export type FlSpeedStat='moveSpeed'|'attackSpeed';
export const FL_SPEED_REBIRTH_CAP:Record<FlSpeedStat,number>={moveSpeed:8,attackSpeed:12};
export const FL_SPEED_SOUL_CAP:Record<FlSpeedStat,number>={moveSpeed:32,attackSpeed:56};
export function flIsSpeedStat(stat:unknown):stat is FlSpeedStat{return stat==='moveSpeed'||stat==='attackSpeed';}
export function flSpeedRebirthCarry(stat:FlSpeedStat,raw:number){return Math.min(FL_SPEED_REBIRTH_CAP[stat],Math.floor(raw*.25));}
export function flCanSpendSpeedSoul(stats:Record<FlSpeedStat,number>,stat:unknown){
 return !flIsSpeedStat(stat)||Number.isInteger(stats[stat])&&stats[stat]>=0&&stats[stat]<FL_SPEED_SOUL_CAP[stat];
}
