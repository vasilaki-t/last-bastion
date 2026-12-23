import type {SkillKey} from './game';
export const REVIEW_SKILLS=['Q','W','E','R'] as const;
export type SkillUsage={casts:number;mana:number;blockedMana:number;blockedCooldown:number};
export type SkillUsageReview=Record<SkillKey,SkillUsage>;
const empty=():SkillUsage=>({casts:0,mana:0,blockedMana:0,blockedCooldown:0});
/** Bounded, observational per-player counters. Never affect combat, rewards or state hashes. */
export class SkillReview{
 private readonly players=Array.from({length:4},()=>Object.fromEntries(REVIEW_SKILLS.map(k=>[k,empty()])) as SkillUsageReview);
 cast(player:number,key:SkillKey,mana:number){const row=this.players[player]?.[key];if(row){row.casts++;row.mana+=mana;}}
 failed(player:number,key:SkillKey,reason:string){const row=this.players[player]?.[key];if(!row)return;if(reason==='mana')row.blockedMana++;else if(reason==='cooldown')row.blockedCooldown++;}
 snapshot(player:number):SkillUsageReview{return Object.fromEntries(REVIEW_SKILLS.map(k=>[k,{...(this.players[player]?.[k]??empty())}])) as SkillUsageReview;}
}
