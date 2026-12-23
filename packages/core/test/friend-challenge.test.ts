import {afterEach,expect,it} from 'vitest';
import {content,DIFFICULTY_IDS} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
import {parseChallenge,challengeCode,challengeId,challengeRun,challengeSpecFromRun,challengeResultCode,parseChallengeResult,parseChallengeScore,compareChallenge,recordChallenge,readChallengeRecords,FRIEND_CHALLENGE_LIMIT,type FriendChallenge} from '../../debug-view/src/friendChallenge';
import {persist,track,resume,clearSave,savedRun,store} from '../../debug-view/src/save';
const spec:FriendChallenge={version:1,hero:'sokol',difficulty:'hell',route:'swamp',seed:42};
afterEach(()=>{clearSave(true,true);clearSave(true);clearSave();});
it('strict roundtrip for all heroes, maps, difficulties and bounded seed; no bonus or contract advantage',()=>{
 for(const hero of Object.keys(content.heroes))for(const difficulty of DIFFICULTY_IDS)for(const {id:route} of EXPEDITION_ROUTES){
  const c={version:1 as const,hero,difficulty,route,seed:999999999},code=challengeCode(c);
  expect(parseChallenge(code)).toEqual(c);
  const exp=readExpedition(challengeRun(c),1);expect(exp?.friendChallenge).toBe(1);expect(exp?.id).toBe(challengeId(c));expect(exp?.bonus).toEqual([emptyBonus()]);expect(exp?.hellCurve).toBeUndefined();
  expect(challengeSpecFromRun(c.seed,c.hero,c.difficulty,exp)).toEqual(c);
 }
 for(const raw of ['v3.sokol.hell.swamp.42','v1.__proto__.hell.swamp.42','v1.sokol.hell.swamp.0042','v1.sokol.hell.bad.42','v1.sokol.hell.swamp.1000000000','v1.sokol.hell.swamp.-1','v1.sokol.hell.swamp.42\n','v1.sokol.hell.swamp.42.r.10.1.100.0.123','https://example.com'])expect(parseChallenge(raw)).toBeUndefined();
 const mutated=readExpedition({...challengeRun(spec),bonus:[{str:6,agi:0,int:0}],contract:'warden',hellCurve:1},1)!;
 expect(mutated.friendChallenge).toBe(1);expect(mutated.bonus).toEqual([emptyBonus()]);expect(mutated.contract).toBeUndefined();expect(mutated.hellCurve).toBeUndefined();
 expect(readExpedition({...challengeRun(spec),bonus:[emptyBonus(),emptyBonus()]},2)?.friendChallenge).toBeUndefined();
});
it('result links are validated self-reported scores and compare in fixed order; bounded records',()=>{
 const good={won:true,wave:10,wall:85,falls:1,ticks:9000};
 const code=challengeCode(spec);expect(parseChallengeResult(challengeResultCode(spec,good))).toEqual({challenge:spec,score:good});
 for(const invalid of [{...good,wall:101},{...good,wave:9},{...good,falls:-1},{...good,ticks:1e10}])expect(parseChallengeScore(invalid)).toBeUndefined();
 expect(parseChallengeResult(challengeResultCode(spec,{...good,wall:101}))).toBeUndefined();
 const worse={...good,wall:80};expect(compareChallenge(good,worse)).toBeLessThan(0);
 let rows=recordChallenge([],code,good,1);expect(recordChallenge(rows,code,worse,2)).toBe(rows);
 expect(recordChallenge(rows,code,{...good,wall:90},3)[0].score.wall).toBe(90);
 for(let i=0;i<100;i++)rows=recordChallenge(rows,challengeCode({...spec,seed:i+100}),good,i+4);
 expect(rows).toHaveLength(FRIEND_CHALLENGE_LIMIT);
 expect(readChallengeRecords(JSON.stringify({version:1,records:rows}))).toEqual(rows);
});
it('real regular expedition and friend challenge saves coexist in separate keys and replay exactly',async()=>{
 const regular={seed:23,hero:'mage',difficulty:'normal',endless:false,waves:10,expedition:{...challengeRun({...spec,hero:'mage',difficulty:'normal',seed:23}),id:'regularrun1',friendChallenge:undefined}};
 const a=new Game(regular.seed,regular.hero,undefined,regular);track(a,regular);a.push({t:'callWave'});a.run(10);persist(true);const prior=JSON.stringify(savedRun(true));
 const meta={seed:spec.seed,hero:spec.hero,difficulty:spec.difficulty,endless:false,waves:10,expedition:challengeRun(spec)},b=new Game(meta.seed,meta.hero,undefined,meta);
 const c=new Game(meta.seed,meta.hero,undefined,meta);expect(b.stateHash()).toBe(c.stateHash());expect(b.expedition?.friendChallenge).toBe(1);expect(b.regionalHell).toBe(false);
 track(b,meta);b.push({t:'callWave'});b.run(160);persist(true);
 expect(JSON.stringify(savedRun(true))).toBe(prior);expect(savedRun(true,true)?.seed).toBe(spec.seed);
 const replay=await resume(()=>{},true,true);expect(replay?.stateHash()).toBe(b.stateHash());
 expect(JSON.stringify(savedRun(true))).toBe(prior);
 clearSave(true,true);expect(savedRun(true,true)).toBeNull();expect(JSON.stringify(savedRun(true))).toBe(prior);
 const key='lb_friend_challenge_run_v1';store().setItem(key,JSON.stringify({...savedRun(true),expedition:challengeRun(spec)}));expect(savedRun(true,true)).toBeNull();
});

it('friend results survive portable backup without replacing a better local score',async()=>{
 const {exportBackup,readBackup,applyBackup,planBackup}=await import('../../debug-view/src/profileBackup');
 const {FRIEND_CHALLENGE_KEY}=await import('../../debug-view/src/friendChallenge');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const source=new Mem(),target=new Mem(),code=challengeCode(spec),other=challengeCode({...spec,seed:88});
 const best={wave:10,won:true,wall:90,falls:0,ticks:9000},worse={...best,wall:60};
 target.setItem(FRIEND_CHALLENGE_KEY,JSON.stringify({version:1,records:[{code,score:best,at:1}]}));
 source.setItem(FRIEND_CHALLENGE_KEY,JSON.stringify({version:1,records:[{code,score:worse,at:2},{code:other,score:best,at:3}]}));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;expect(applyBackup(target,planBackup(target,backup))).toBe('ok');
 const rows=readChallengeRecords(target.getItem(FRIEND_CHALLENGE_KEY));expect(rows).toHaveLength(2);expect(rows.find(x=>x.code===code)?.score).toEqual(best);expect(rows.find(x=>x.code===other)?.score).toEqual(best);expect(planBackup(target,backup).changes).toEqual([]);
});
it('v2 freezes the v21 kit with zero bonuses, validates both protocols and never changes v1 results',async()=>{
 const {expeditionHeroesV5,expeditionHeroesV6}=await import('@lb/content');
 for(const hero of Object.keys(content.heroes))for(const difficulty of DIFFICULTY_IDS)for(const {id:route} of EXPEDITION_ROUTES){
  const c:FriendChallenge={version:2,hero,difficulty,route,seed:999999999},run=challengeRun(c),exp=readExpedition(run,1)!;
  expect(parseChallenge(challengeCode(c))).toEqual(c);expect(exp.friendChallenge).toBe(2);expect(exp.heroBalance).toBe(1);
  expect(exp.regionalBalance).toBe(difficulty==='hell'?undefined:1);expect(exp.hellBalance).toBe(difficulty==='hell'?1:undefined);
  expect(challengeSpecFromRun(c.seed,c.hero,difficulty,exp)).toEqual(c);
  expect(readExpedition({...run,bonus:[{str:6,agi:0,int:0}],contract:'warden'},1)?.bonus).toEqual([emptyBonus()]);
  expect(readExpedition({...run,heroBalance:undefined},1)?.friendChallenge).toBeUndefined();
  expect(readExpedition({...run,bossHunt:1},1)?.friendChallenge).toBeUndefined();
 }
 const c={...spec,version:2 as const,difficulty:'normal' as const,hero:'druid'},meta={seed:c.seed,hero:c.hero,difficulty:c.difficulty,endless:false,waves:10,expedition:challengeRun(c)};
 const g=new Game(c.seed,c.hero,undefined,meta),old=new Game(c.seed,c.hero,undefined,{...meta,expedition:challengeRun({...c,version:1})});
 expect(g.hero.def).toEqual(expeditionHeroesV6[c.hero]);expect(old.hero.def).toEqual(expeditionHeroesV5[c.hero]);expect(g.stateHash()).not.toBe(old.stateHash());
 track(g,meta);g.push({t:'learn',key:'Q'});g.push({t:'callWave'});g.run(160);persist(true);
 expect(savedRun(true,true)?.expedition?.friendChallenge).toBe(2);expect(savedRun(true)).toBeNull();expect((await resume(()=>{},true,true))?.stateHash()).toBe(g.stateHash());
 const score={won:true,wave:10,wall:88,falls:1,ticks:13000};expect(parseChallengeResult(challengeResultCode(c,score))).toEqual({challenge:c,score});
 const rows=recordChallenge(recordChallenge([],challengeCode({...c,version:1}),score,1),challengeCode(c),score,2);expect(rows).toHaveLength(2);
});
