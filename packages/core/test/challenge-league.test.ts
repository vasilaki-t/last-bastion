import {expect,it} from 'vitest';
import {LEAGUE_TRIALS,leagueTrial,leagueMedal,leagueProgress,leagueSpotlight,parseChallenge,challengeRun,recordChallenge,readChallengeRecords,FRIEND_CHALLENGE_LIMIT,challengeCode,type ChallengeRecord} from '../../debug-view/src/friendChallenge';
const win={wave:10,won:true,wall:100,falls:0,ticks:999};
it('twelve immutable diverse trials, all available regardless of weekly spotlight, with equal start',()=>{
 expect(new Set(LEAGUE_TRIALS.map(t=>t.code)).size).toBe(12);
 expect(new Set(LEAGUE_TRIALS.map(t=>parseChallenge(t.code)?.hero)).size).toBe(12);
 expect(new Set(LEAGUE_TRIALS.map(t=>parseChallenge(t.code)?.route)).size).toBe(6);
 for(const t of LEAGUE_TRIALS){const s=parseChallenge(t.code)!;expect(s).toBeDefined();expect(challengeRun(s).bonus).toEqual([{str:0,agi:0,int:0}]);expect(leagueTrial(t.code)).toEqual(t);}
 for(let i=-12;i<24;i++)expect(leagueTrial(leagueSpotlight(Date.UTC(2026,11,21)+i*604800000).code)).toBeDefined();
 expect(new Set(Array.from({length:12},(_,i)=>leagueSpotlight(Date.UTC(2026,11,21)+i*604800000).code)).size).toBe(12);
});
it('medals are monotonic with the score order and cannot be obtained by importing a friend link',()=>{
 for(const t of LEAGUE_TRIALS){
 expect(leagueMedal(t.code,undefined)).toBe(0);
 expect(leagueMedal(t.code,{...win,won:false,wave:6,wall:0})).toBe(0);
 expect(leagueMedal(t.code,{...win,won:false,wave:7,wall:0})).toBe(1);
 expect(leagueMedal(t.code,{...win,wall:t.gold-1})).toBe(2);
 expect(leagueMedal(t.code,{...win,wall:t.gold})).toBe(3);
 }
 expect(leagueProgress([]).reduce<number>((a,b)=>a+b,0)).toBe(0);
});
it('curated records survive ordinary history rollover, backup, and worse replays',async()=>{
 let rows:ChallengeRecord[]=[];
 for(const [i,t] of LEAGUE_TRIALS.entries())rows=recordChallenge(rows,t.code,win,i+1);
 const c=parseChallenge(LEAGUE_TRIALS[0].code)!;
 for(let i=0;i<100;i++)rows=recordChallenge(rows,challengeCode({...c,seed:i}),win,i+100);
 expect(rows).toHaveLength(FRIEND_CHALLENGE_LIMIT);expect(leagueProgress(rows)).toEqual(Array(12).fill(3));
 expect(recordChallenge(rows,LEAGUE_TRIALS[0].code,{...win,wall:0},999)).toBe(rows);
 expect(leagueProgress(readChallengeRecords(JSON.stringify({version:1,records:rows})))).toEqual(Array(12).fill(3));
 const {exportBackup,readBackup,applyBackup,planBackup}=await import('../../debug-view/src/profileBackup');
 const {FRIEND_CHALLENGE_KEY}=await import('../../debug-view/src/friendChallenge');
 class Mem{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const source=new Mem(),target=new Mem();source.setItem(FRIEND_CHALLENGE_KEY,JSON.stringify({version:1,records:rows}));
 const backup=readBackup(JSON.stringify(exportBackup(source,1).backup))!;expect(applyBackup(target,planBackup(target,backup))).toBe('ok');
 expect(leagueProgress(readChallengeRecords(target.getItem(FRIEND_CHALLENGE_KEY)))).toEqual(Array(12).fill(3));
});
