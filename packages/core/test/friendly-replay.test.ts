import {it,expect} from 'vitest';
import {ARENA_HEROES,type ArenaHero} from '../../debug-view/src/arena';
import {beginFriendly,resolveFriendly,FRIENDLY_RULES,duelStats} from '../../debug-view/src/friendlyDuel';
import {choosePracticeAction} from '../../debug-view/src/friendlyPractice';
import {readDuelReplay,roundAlternatives,outcome,type DuelReplay} from '../../debug-view/src/friendlyReplay';
it('reconstructs every resolved round, same final state and result, all heroes and perspectives',()=>{
 for(const hero of Object.keys(ARENA_HEROES) as ArenaHero[]){
  const replay:DuelReplay={rules:FRIENDLY_RULES,kits:[{hero,alt:true},{hero:'lera',alt:false}],moves:[],side:0};
  let s=beginFriendly(replay.kits);const states=[s];
  while(s.winner===null){const a=choosePracticeAction(s,'tactician',0)!,b=choosePracticeAction(s,'novice',1)!;replay.moves.push([a,b]);s=resolveFriendly(s,[a,b]);states.push(s);}
  const trace=readDuelReplay(replay)!;expect(trace.states).toEqual(states);
  expect(outcome(trace.states.at(-1)!,0)).toBe(outcome(s,0));
  for(const side of [0,1] as const){
   const tr=readDuelReplay({...replay,side})!;
   for(let i=0;i<replay.moves.length;i++){
    const alternatives=roundAlternatives(tr,i);
    for(const x of alternatives){
     expect(x.action).not.toBe(replay.moves[i][side]);expect(x.result).toEqual(resolveFriendly(states[i],side===0?[x.action,replay.moves[i][1]]:[replay.moves[i][0],x.action]));
    }
   }
  }
 }
});
it('rejects illegal, truncated, overlong and appended after-finish records',()=>{
 const r:DuelReplay={rules:FRIENDLY_RULES,kits:[{hero:'warrior',alt:false},{hero:'mage',alt:false}],moves:[],side:0};
 expect(readDuelReplay(r)).toBeUndefined();
 expect(readDuelReplay({...r,moves:[['heavy','heavy']]},false)).toBeUndefined();
 expect(readDuelReplay({...r,moves:[['advance','advance']],rules:999})).toBeUndefined();
 expect(readDuelReplay({...r,side:2})).toBeUndefined();
 let s=beginFriendly(r.kits);while(s.winner===null){const a=choosePracticeAction(s,'tactician',0)!,b=choosePracticeAction(s,'novice',1)!;r.moves.push([a,b]);s=resolveFriendly(s,[a,b]);}
 expect(readDuelReplay({...r,moves:r.moves.slice(0,-1)})).toBeUndefined();
 expect(readDuelReplay({...r,moves:[...r.moves,['guard','guard']]})).toBeUndefined();
 expect(readDuelReplay({...r,moves:Array(31).fill(['guard','guard'])})).toBeUndefined();
});
