import {content} from '@lb/content';
import {heroBuild,type ExpeditionProfile,freePoints} from './expeditionProfile';
import {guildPatrolLegs,guildTeamOK,type GuildPatrolSeries} from './guildPatrol';
import type {ExpeditionRouteId} from '@lb/core';
export function guildHeroReadiness(p:ExpeditionProfile,id:string,route:ExpeditionRouteId){
 const h=heroBuild(p,id),stat=Object.hasOwn(content.heroes,id)?content.heroes[id].primary:'str',points=h.bonus.str+h.bonus.agi+h.bonus.int;
 const routeTier=h.routes?.[route]??0,unspent=freePoints(h);
 return {routeTier,points,unspent,primary:h.bonus[stat],xp:h.xp,score:routeTier*12+points*2+h.bonus[stat]*3};
}
/** Prefer demonstrated route experience and allocated stats. No hidden strength bonus. */
export function recommendGuildTeam(p:ExpeditionProfile,series?:GuildPatrolSeries):[string,string,string]{
 const ids=Object.keys(content.heroes),scores=guildPatrolLegs(series).map(l=>Object.fromEntries(ids.map(id=>[id,guildHeroReadiness(p,id,l.route).score])));
 let best:[string,string,string]=['warrior','archer','mage'],max=-1;
 for(const a of ids)for(const b of ids)for(const c of ids){const team=[a,b,c];if(!guildTeamOK(team))continue;
  // Final frontier gets precedence on equally strong school combinations.
  const score=scores[0][a]*100+scores[1][b]*101+scores[2][c]*102;
  if(score>max){max=score;best=team;}
 }return best;
}
