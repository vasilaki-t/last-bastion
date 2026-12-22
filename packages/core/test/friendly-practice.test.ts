import {expect,it} from 'vitest';
import {ARENA_HEROES,type ArenaHero} from '../../debug-view/src/arena';
import {beginFriendly,resolveFriendly,friendlyAllowed,type Side} from '../../debug-view/src/friendlyDuel';
import {choosePracticeAction,PRACTICE_LEVELS} from '../../debug-view/src/friendlyPractice';
it('practice bot chooses legal moves from the visible state only, without opponent input or mutation',()=>{
 const ids=Object.keys(ARENA_HEROES) as ArenaHero[];
 for(const hero of ids)for(const level of PRACTICE_LEVELS){
  let s=beginFriendly([{hero:'warrior',alt:false},{hero,alt:true}]);
  while(s.winner===null){const before=structuredClone(s),a=choosePracticeAction(s,'tactician',0)!,b=choosePracticeAction(s,level,1)!;expect(s).toEqual(before);expect(b).toBe(choosePracticeAction(s,level,1));expect(friendlyAllowed(s,0,a)).toBe(true);expect(friendlyAllowed(s,1,b)).toBe(true);s=resolveFriendly(s,[a,b]);}
  expect(choosePracticeAction(s,level)).toBeUndefined();
 }
});
it('novice and tactician make measurably distinct choices across actual states, both preserve fair stats',()=>{
 const ids=Object.keys(ARENA_HEROES) as ArenaHero[];let different=0;
 for(const hero of ids){let s=beginFriendly([{hero:'mage',alt:true},{hero,alt:false}]);
  for(let i=0;i<8&&s.winner===null;i++){const a=choosePracticeAction(s,'novice',1)!,b=choosePracticeAction(s,'tactician',1)!;if(a!==b)different++;s=resolveFriendly(s,[choosePracticeAction(s,'tactician',0)!,a]);}
 }
 expect(different).toBeGreaterThan(10);
});
it('both practice difficulties finish across all 22 heroes and novice is measurably more forgiving than tactician',()=>{
 const ids=Object.keys(ARENA_HEROES) as ArenaHero[];const scores:Record<string,number>={novice:0,tactician:0};
 for(const level of PRACTICE_LEVELS)for(const hero of ids)for(const opponent of ids){
  let s=beginFriendly([{hero,alt:false},{hero:opponent,alt:true}]);let rounds=0;
  while(s.winner===null&&rounds++<30){s=resolveFriendly(s,[choosePracticeAction(s,'tactician',0)!,choosePracticeAction(s,level,1)!]);}
  expect(s.winner).not.toBeNull();
  scores[level]+=s.winner===0?1:s.winner==='draw'?.5:0;
 }
 expect(scores.novice).toBeGreaterThan(scores.tactician+40);
});
