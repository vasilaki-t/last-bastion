import {type Game, KIND, FLAG} from '@lb/core';

/** Final-portal roster, never a recycled entity ID. Favors an engaged foe
 * before a sleeping portal, and keeps the player's explicit choice. */
export function finaleTargets(g:Game){
 const w=g.w,h=g.heroId,focus=g.focusedEnemy();
 const rows=g.finalBossMarkers().map(m=>({...m,gen:m.alive?w.gen[m.id]:-1,waiting:m.alive&&g.waitingBosses.has(m.id),distance:m.alive?Math.max(0,w.gap(h,m.id)):Infinity}));
 const live=rows.filter(r=>r.alive);
 // Actual boss HP and offensive pressure determine a suggested opener.
 // The player may still select any portal; a living engaged target comes first.
 const score=(id:number)=>w.maxHp[id]*Math.sqrt(w.dmg[id]/Math.max(.3,w.atkInt[id]))*(1+w.range[id]/20);
 const sleeping=live.length>0&&live.every(r=>r.waiting);
 const leftovers=!live.length||(g.expedition?.curve===1&&sleeping)?Array.from({length:w.n},(_,id)=>id).filter(id=>w.alive[id]&&w.kind[id]===KIND.enemy&&!(w.flags[id]&FLAG.neutral)&&!live.some(m=>m.id===id)).sort((a,b)=>w.gap(h,a)-w.gap(h,b)||a-b):[];
 const ready=sleeping&&leftovers.length===0;
 const preferred=live.find(r=>r.id===focus)??live.sort((a,b)=>Number(a.waiting)-Number(b.waiting)||
   (g.expedition?.curve===1&&a.waiting&&b.waiting?score(a.id)-score(b.id):0)||a.distance-b.distance||a.number-b.number)[0];
 const cleanup=leftovers.find(id=>id===focus)??leftovers[0];
 const betweenCleanup=sleeping&&leftovers.length>0;
 return {rows,preferred,remaining:live.length,total:rows.length,cleanup,cleanupCount:leftovers.length,ready,betweenCleanup};
}
