import {MANA_DRAUGHT,MANA_BELT_MAX,KIND,FLAG,type Game,type Command} from '@lb/core';
export const AUTO_MANA_KEY='lb_auto_mana_v1';
export function autoManaEligible(g:Game|null|undefined):g is Game{
 return !!g?.manaBeltLimited&&g.playerCount===1&&g.expedition?.friendChallenge===undefined&&!g.academy;
}
const usedKeys=['Q','W','E','R'] as const;
/** Optional real paid supply; keep at least one of the two potions for the
 * finale, never spend the repair reserve, and only drink during actual combat. */
export function manaSupplyCommand(g:Game):Command|null{
 if(!autoManaEligible(g)||g.state!=='playing'||!g.w.alive[g.heroId]||g.returnAt)return null;
 const stock=g.manaDraughts(),allowance=g.manaDraughtAllowance(),w=g.w,h=g.heroId;
 if(g.wave>=4&&g.inPlaza()&&g.hero.items.length>=3&&stock<MANA_BELT_MAX&&allowance!==null&&allowance>0){
  const it=g.item(MANA_DRAUGHT),reserve=Math.max(g.autoGear?.reserve??0,g.autoRepair?1:0) as 0|1|2;
  if(it&&g.atShop(it.shop,true)&&g.gold>=g.itemPrice(it)+g.gearReserve(reserve))return {t:'buy',item:MANA_DRAUGHT,plaza:true};
 }
 if(g.wave<6||!g.canDrinkManaDraught()||g.mana>g.maxMana()*.25||(!g.finalBossTotal&&stock<=1))return null;
 if(!usedKeys.some(k=>!!g.ability(k)?.effects&&(g.hero.skills[k]??0)>0&&g.cds[k]<=0&&g.mana<g.manaCost(k)))return null;
 let enemies=0,boss=false;
 for(let i=0;i<w.n;i++){
  if(!w.alive[i]||w.kind[i]!==KIND.enemy||w.flags[i]&FLAG.neutral||g.waitingBosses.has(i)||w.gap(h,i)>12)continue;
  enemies++;if(w.flags[i]&FLAG.boss)boss=true;if(enemies>=2||boss)return {t:'manaDraught'};
 }
 return null;
}
