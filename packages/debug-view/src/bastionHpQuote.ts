import type {Game} from '@lb/core';

/** Mirror the configured flat HP grant of upgradeBastion, rather than treating it
 * as a percentage of a chapter-scaled (or previously upgraded) maximum. */
export function bastionHpQuote(g:Game){
 const amount=g.c.bastion.hp*g.c.bastion.upgrades.hp;
 const currentMax=g.w.maxHp[g.bastionId];
 return {amount,percent:currentMax>0?100*amount/currentMax:0};
}
