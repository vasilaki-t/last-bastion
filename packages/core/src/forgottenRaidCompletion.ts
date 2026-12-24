/** Regional patrol victory is a single atomic transition shared by ticks and active abilities. */
export function flCompleteRegionalRaid<M extends {raid?:boolean;hp:number}>(s:{raidActive:boolean;mobs:M[];patrolRaids:number},h:{gold:number},announce:()=>void){
 if(!s.raidActive||s.mobs.some(m=>m.raid&&m.hp>0))return false;
 s.raidActive=false;s.mobs=s.mobs.filter(m=>!m.raid);s.patrolRaids++;h.gold+=100+Math.min(15,s.patrolRaids)*5;announce();return true;
}
