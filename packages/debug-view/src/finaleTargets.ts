import {type Game, KIND, FLAG} from '@lb/core';

/** Final-portal roster, never a recycled entity ID. Favors an engaged foe
 * before a sleeping portal, and keeps the player's explicit choice. */
export function finaleTargets(g:Game){
 const w=g.w,h=g.heroId,focus=g.focusedEnemy();
 const rows=g.finalBossMarkers().map(m=>({...m,gen:m.alive?w.gen[m.id]:-1,waiting:m.alive&&g.waitingBosses.has(m.id),distance:m.alive?Math.max(0,w.gap(h,m.id)):Infinity}));
 const live=rows.filter(r=>r.alive);
 const preferred=live.find(r=>r.id===focus)??live.sort((a,b)=>Number(a.waiting)-Number(b.waiting)||a.distance-b.distance||a.number-b.number)[0];
 const leftover=live.length?[]:Array.from({length:w.n},(_,id)=>id).filter(id=>w.alive[id]&&w.kind[id]===KIND.enemy&&!(w.flags[id]&FLAG.neutral)).sort((a,b)=>w.gap(h,a)-w.gap(h,b)||a-b);
 const cleanup=leftover.find(id=>id===focus)??leftover[0];
 return {rows,preferred,remaining:live.length,total:rows.length,cleanup,cleanupCount:leftover.length};
}
