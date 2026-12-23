import {type Game} from '@lb/core';
import {EXPEDITION_FINAL_STAGES} from '@lb/content';
import {finaleTargets} from './finaleTargets';
import {codexAdvice} from './enemyCodex';

/** Actual portal roster and the prospective rank applied at awakening.
 * No stat mutation, no speculative boss names, no reward or purchase. */
export function finaleScout(g:Game){
 const status=finaleTargets(g);
 if(g.expedition?.curve!==1||g.state!=='playing'||!g.w.alive[g.heroId]||!status.ready)return null;
 const rank=Math.min(EXPEDITION_FINAL_STAGES.length,g.finalAwakened+1),scale=EXPEDITION_FINAL_STAGES[rank-1],w=g.w;
 return {rank,rows:status.rows.filter(r=>r.alive&&r.waiting).map(r=>{
  const d=g.c.enemies[g.enemyTypes[w.type[r.id]]];
  return {...r,name:d.name,hp:Math.ceil(w.maxHp[r.id]*scale.hp),damage:Math.ceil(w.dmg[r.id]*scale.damage),
   recommended:status.preferred?.id===r.id,advice:codexAdvice(d).slice(1)};
 })};
}
