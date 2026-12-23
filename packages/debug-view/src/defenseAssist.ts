// Optional solo accessibility assist: spend only real mana and cooldowns,
// never take movement, aim, ultimate or target selection away from the player.
import {KIND,FLAG,type Game,type Command,type SkillKey} from '@lb/core';
export const AUTO_DEFENSE_KEY='lb_auto_defense_v1';
export function defenseAssistAllowed(g:Game|null|undefined):g is Game{
 return !!g?.expedition&&g.playerCount===1&&g.expedition.friendChallenge===undefined&&!g.academy;
}
const keys=['Q','W','E'] as const;
export function defenseAssistCommand(g:Game):Command|null{
 if(!defenseAssistAllowed(g)||g.state!=='playing'||g.returnAt||!g.w.alive[g.heroId])return null;
 const w=g.w,h=g.heroId,ratio=w.hp[h]/w.maxHp[h];if(ratio>=.55||ratio<=0)return null;
 let threatened=false;
 for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy&&!(w.flags[i]&FLAG.neutral)&&!g.waitingBosses.has(i)&&w.gap(h,i)<=8){threatened=true;break;}
 if(!threatened)return null;
 const candidates: {key:SkillKey;priority:number;cost:number}[]=[];
 for(const key of keys){
  const a=g.ability(key);if(!a?.effects||a.kind!=='active'||a.target!=='self'||!g.canCast(key))continue;
  if(a.effects.some(e=>e.type==='dash'||e.type==='blink'))continue;
  const heal=a.effects.some(e=>e.type==='heal_self'||e.type==='zone'&&!!e.heal);
  const shield=a.effects.some(e=>e.type==='shield');
  const usableHeal=heal&&ratio<.45,usableShield=shield&&!(g.shield>0&&g.shieldT>0);
  if(!usableHeal&&!usableShield)continue;
  candidates.push({key,priority:Number(usableHeal)*2+Number(usableShield),cost:g.manaCost(key)});
 }
 const best=candidates.sort((a,b)=>b.priority-a.priority||a.cost-b.cost)[0];
 return best?{t:'cast',key:best.key}:null;
}
