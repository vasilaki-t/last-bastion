import {type Game,type SkillKey} from '@lb/core';

/** A mana-starved hero can choose to retreat in the expedition finale.
 * Only learned active abilities count; this is a UI hint, not free mana. */
export function finaleManaRecovery(g:Game) {
 const manaRatio=g.mana/Math.max(1,g.maxMana());
 const costs=(['Q','W','E','R'] as SkillKey[]).filter(key=>g.ability(key)?.effects&&(g.hero.skills[key]??0)>0).map(key=>g.manaCost(key));
 const final=g.expedition?.curve===1&&g.finalBossMarkers().some(m=>m.alive);
 const starved=!!final&&costs.length>0&&manaRatio<=.15&&costs.every(cost=>g.mana<cost);
 return {manaRatio,starved,final:!!final};
}
/** During a fight show the actual awakened rank, not the next sleeping rank. */
export function finaleThreatRank(g:Game,id:number) {
 if(g.expedition?.curve!==1)return 0;
 const marker=g.finalBossMarkers().find(m=>m.alive&&m.id===id);
 return marker?.awakened??Math.min(4,g.finalAwakened+1);
}
