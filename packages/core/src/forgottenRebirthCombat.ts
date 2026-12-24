/** Explicit validated world-cycle input; no clocks, rewards, persistence or reset side effects. */
export function flRebirthCombatFactors(cycle:string='0'){
 const valid=typeof cycle==='string'&&/^(0|[1-9][0-9]*)$/.test(cycle);
 const n=valid?(cycle.length>4?1000:Math.min(1000,Number(cycle))):0;
 return {enemy:1+.85*n/(n+6),hero:1/(1+.45*n/(n+6))};
}
