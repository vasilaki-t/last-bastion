import {REVIEW_SKILLS,type SkillUsageReview} from '../../core/src/skillReview';
import type {SkillKey} from '@lb/core';
export type SkillIssue={key:SkillKey;reason:'mana'|'cooldown';count:number};
/** Use actual failures for each active skill. A blocked attempt has exactly one
 * engine-assigned reason; a high count is not proof that a cast missed. */
export function strongestSkillIssue(usage:SkillUsageReview,active:readonly SkillKey[]):SkillIssue|undefined{
 let best:SkillIssue|undefined;
 for(const key of REVIEW_SKILLS){
  if(!active.includes(key))continue;
  for(const [reason,count] of [['mana',usage[key].blockedMana],['cooldown',usage[key].blockedCooldown]] as const){
   if(count>0&&(!best||count>best.count))best={key,reason,count};
  }
 }
 return best;
}
export function blockedSkillSummary(usage:SkillUsageReview,key:SkillKey){
 const r=usage[key];return {mana:r.blockedMana,cooldown:r.blockedCooldown,total:r.blockedMana+r.blockedCooldown};
}
/** Choose a comparison only from same hero, map, mode, and exact balance version. */
export function previousSkillRun<T extends {id:string;hero:string;chapter:number;mode:string;difficulty:string;at:number;partySize?:number;skillUsage?:SkillUsageReview}>(rows:readonly T[],current:T):T|undefined{
 return rows.filter(r=>r.id!==current.id&&r.hero===current.hero&&r.chapter===current.chapter&&r.mode===current.mode&&r.difficulty===current.difficulty&&r.partySize===current.partySize&&r.at<=current.at&&r.skillUsage).sort((a,b)=>b.at-a.at)[0];
}
