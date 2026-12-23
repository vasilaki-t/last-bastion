import {canLearn,canPickTalent,skillsMaxed,type Command,type Game,type SkillKey} from '@lb/core';
export const AUTO_TRAIN_KEY='lb_auto_training_v1';
export function nextTrainingCommand(g:Game):Command|undefined{
 if(!g.expedition||!!g.expedition.friendChallenge||g.playerCount!==1||g.state!=='playing'||g.academy)return;
 const h=g.hero;if(!g.w.alive[g.heroId])return;
 if(h.points>0){
  const key=h.def.skillOrder.find(k=>canLearn(h,k,g.c)) as SkillKey|undefined;
  if(key)return {t:'learn',key};
  if(skillsMaxed(h))return {t:'pointToStat',stat:h.def.primary};
 }
 const tier=(h.def.talents??[]).findIndex((_,i)=>canPickTalent(h,i,g.c));
 if(tier>=0){const choice=h.def.talents![tier].findIndex(t=>!!t.ability&&(h.skills[t.ability.key]??0)>0);return {t:'talent',tier,choice:choice===1?1:0};}
}

/** Manual growth choices; independent of automatic training and usable in story. */
export function storyGrowthOpportunity(g:Game){
 const h=g.hero;
 const tier=(h.def.talents??[]).findIndex((_,i)=>canPickTalent(h,i,g.c));
 const spare=h.points>0&&h.def.abilities.every(a=>!canLearn(h,a.key,g.c));
 return {tier,spare};
}
