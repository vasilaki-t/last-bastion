import {DUEL_ACTIONS,duelStats,duelSkill,friendlyAllowed,resolveFriendly,type FriendlyDuel,type Side} from './friendlyDuel';
import type {ArenaAction} from './arena';
export const PRACTICE_LEVELS=['novice','tactician'] as const;
export type PracticeLevel=typeof PRACTICE_LEVELS[number];
const legal=(s:FriendlyDuel,i:Side)=>DUEL_ACTIONS.filter(a=>friendlyAllowed(s,i,a));
const score=(s:FriendlyDuel,i:Side)=>{
 if(s.winner!==null)return s.winner===i?10:s.winner==='draw'?0:-10;
 const p=s.players[i],e=s.players[1-i],a=duelStats(p),b=duelStats(e),gap=Math.abs(p.cell-e.cell);
 // Health advantage is the main goal. Stamina and effective distance are tie-breakers.
 return 5*(p.hp/a.hp-e.hp/b.hp)+.04*(p.stamina-e.stamina)-.07*Math.max(0,gap-a.range)+.025*Math.max(0,gap-b.range);
};
const join=(side:Side,a:ArenaAction,b:ArenaAction):[ArenaAction,ArenaAction]=>side===0?[a,b]:[b,a];
function estimate(s:FriendlyDuel,i:Side,a:ArenaAction,level:PracticeLevel){
 const opp=(1-i) as Side,others=legal(s,opp);
 if(!others.length)return -10;
 const vals=others.map(b=>score(resolveFriendly(s,join(i,a,b)),i));
 return vals.reduce((x,y)=>x+y,0)/vals.length;
}
/** Bot depends only on the visible start-of-round state, never the human move. */
export function choosePracticeAction(s:FriendlyDuel,level:PracticeLevel,side:Side=1):ArenaAction|undefined{
 if(s.winner!==null)return;
 const choices=legal(s,side);if(!choices.length)return;
 const p=s.players[side],e=s.players[1-side],gap=Math.abs(p.cell-e.cell),h=duelStats(p),skill=duelSkill(p),can=(x:ArenaAction)=>choices.includes(x);
 if(level==='novice'){
  if(gap>h.range){if(can('skill')&&skill.advance)return 'skill';if(can('advance'))return 'advance';}
  if(p.stamina<2&&can('guard'))return 'guard';
  if(can('skill')&&s.round%2===0)return 'skill';
  if(can('heavy')&&s.round%3===0)return 'heavy';
  if(can('quick'))return 'quick';
  if(can('advance'))return 'advance';
  return choices[0];
 }
 // At distance a pure guard stalemate isn't productive. Advance when no strike can reach.
 if(gap>h.range&&!can('skill')&&can('advance'))return 'advance';
 const best=choices.map((a,i)=>({a,i,q:estimate(s,side,a,level)})).sort((a,b)=>b.q-a.q||a.i-b.i)[0];
 return best?.a;
}
