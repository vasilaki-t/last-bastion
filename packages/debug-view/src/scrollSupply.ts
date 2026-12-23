import {RETURN_SCROLL,type Game,type Command} from '@lb/core';
export const AUTO_SCROLL_KEY='lb_auto_scroll_v1';
export function autoScrollEligible(g:Game|null|undefined):g is Game{
 return !!g?.scrollBelt&&g.playerCount===1&&g.expedition?.friendChallenge===undefined&&!g.academy;
}
/** Refill a single ordinary paid scroll, never spending the repair/build reserve. */
export function scrollSupplyCommand(g:Game):Command|null{
 if(!autoScrollEligible(g)||g.state!=='playing'||!g.w.alive[g.heroId]||g.returnScrolls()>0||!g.inPlaza())return null;
 const it=g.item(RETURN_SCROLL);
 if(!it||!g.atShop(it.shop,true))return null;
 const reserve=Math.max(g.autoGear?.reserve??0,g.autoRepair?1:0) as 0|1|2;
 if(g.gold<g.itemPrice(it)+g.gearReserve(reserve))return null;
 return {t:'buy',item:RETURN_SCROLL,plaza:true};
}
