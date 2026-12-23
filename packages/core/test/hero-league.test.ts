import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {parseChallenge,recordChallenge,challengeRun,challengeCode,FRIEND_CHALLENGE_LIMIT,LEAGUE_TRIALS,type ChallengeRecord} from '../../debug-view/src/friendChallenge';
import {HERO_LEAGUE_TRIALS,heroLeagueMedal,heroLeagueProgress} from '../../debug-view/src/heroLeague';
it('all heroes cover the four difficulties and all six maps in fixed v2 trials; league records survive unrelated games',()=>{
 const specs=HERO_LEAGUE_TRIALS.map(t=>parseChallenge(t.code)!);expect(new Set(specs.map(c=>c.hero))).toEqual(new Set(Object.keys(content.heroes)));expect(new Set(specs.map(c=>c.route)).size).toBe(6);expect(new Set(specs.map(c=>c.difficulty)).size).toBe(4);
 expect(specs.every(c=>c.version===2&&challengeRun(c).heroBalance===1)).toBe(true);
 let rows:ChallengeRecord[]=[];for(const t of HERO_LEAGUE_TRIALS){const best={won:true,wave:10,wall:t.gold,falls:0,ticks:200};expect(heroLeagueMedal(t.code,best)).toBe(3);expect(heroLeagueMedal(t.code,{...best,wall:t.gold-1})).toBe(2);expect(heroLeagueMedal(t.code,{...best,won:false,wave:7})).toBe(1);rows=recordChallenge(rows,t.code,best,1);}
 for(const t of LEAGUE_TRIALS)rows=recordChallenge(rows,t.code,{won:true,wave:10,wall:t.gold,falls:0,ticks:200},1);
 for(let i=0;i<140;i++)rows=recordChallenge(rows,challengeCode({...specs[0],seed:i}),{won:false,wave:4,wall:0,falls:0,ticks:200},i+2);
 expect(rows.length).toBe(FRIEND_CHALLENGE_LIMIT);expect(heroLeagueProgress(rows).reduce<number>((a,b)=>a+b,0)).toBe(HERO_LEAGUE_TRIALS.length*3);expect(LEAGUE_TRIALS.every(t=>rows.some(r=>r.code===t.code))).toBe(true);
});
