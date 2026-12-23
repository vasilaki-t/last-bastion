import {content,DIFFICULTY_IDS} from '@lb/content';
import {EXPEDITION_ROUTES,emptyBonus,type ExpeditionRouteId,type ExpeditionRun} from '@lb/core';
type DifficultyId=typeof DIFFICULTY_IDS[number];
export const FRIEND_CHALLENGE_KEY='lb_friend_challenges_v1';
export const FRIEND_CHALLENGE_LIMIT=50;
export type FriendChallenge={version:1;hero:string;difficulty:DifficultyId;route:ExpeditionRouteId;seed:number};
export type ChallengeScore={wave:number;won:boolean;wall:number;falls:number;ticks:number};
export type ChallengeRecord={code:string;score:ChallengeScore;at:number};
const integer=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=max;
export function parseChallenge(raw:unknown):FriendChallenge|undefined{
 if(typeof raw!=='string'||raw.length>80)return;
 const m=/^v1\.([a-z]+)\.(easy|normal|hard|hell)\.(meadow|winter|ash|swamp|desert|sunken)\.(0|[1-9][0-9]{0,8})$/.exec(raw);
 if(!m||!Object.hasOwn(content.heroes,m[1])||!DIFFICULTY_IDS.some(x=>x===m[2])||!EXPEDITION_ROUTES.some(x=>x.id===m[3]))return;
 const seed=Number(m[4]);if(!integer(seed,999999999))return;
 return {version:1,hero:m[1],difficulty:m[2] as DifficultyId,route:m[3] as ExpeditionRouteId,seed};
}
export function challengeCode(c:FriendChallenge){return `v1.${c.hero}.${c.difficulty}.${c.route}.${c.seed}`;}
export function challengeId(c:FriendChallenge){return 'ch1'+c.hero+c.difficulty+c.route+c.seed.toString(36);}
export function challengeRun(c:FriendChallenge):ExpeditionRun{
 // Challenge v1 freezes the solo v14 roster, zero permanent stats and paid TP belt.
 return {id:challengeId(c),bonus:[emptyBonus()],route:c.route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,friendChallenge:1};
}
export function challengeSpecFromRun(seed:number,hero:string,difficulty:string,expedition:ExpeditionRun|undefined):FriendChallenge|undefined{
 if(expedition?.friendChallenge!==1)return;
 const c=parseChallenge(`v1.${hero}.${difficulty}.${expedition.route}.${seed}`);
 if(!c||challengeId(c)!==expedition.id||expedition.contract||expedition.hellCurve||expedition.bonus.length!==1||Object.values(expedition.bonus[0]).some(x=>x!==0))return;
 return c;
}
export function challengeResultCode(c:FriendChallenge,s:ChallengeScore){return `${challengeCode(c)}.r.${s.wave}.${Number(s.won)}.${s.wall}.${s.falls}.${s.ticks}`;}
export function parseChallengeResult(raw:unknown){
 if(typeof raw!=='string'||raw.length>150)return;
 const m=/^(v1\.[a-z]+\.(?:easy|normal|hard|hell)\.(?:meadow|winter|ash|swamp|desert|sunken)\.(?:0|[1-9][0-9]{0,8}))\.r\.(0|[1-9][0-9]?)\.([01])\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,6})\.(0|[1-9][0-9]{0,8})$/.exec(raw);
 if(!m)return;const challenge=parseChallenge(m[1]),score=parseChallengeScore({wave:Number(m[2]),won:m[3]==='1',wall:Number(m[4]),falls:Number(m[5]),ticks:Number(m[6])});
 return challenge&&score?{challenge,score}:undefined;
}
export function parseChallengeScore(raw:unknown):ChallengeScore|undefined{
 if(!raw||typeof raw!=='object')return;
 const r=raw as Partial<ChallengeScore>;
 if(!integer(r.wave,10)||typeof r.won!=='boolean'||r.won&&r.wave!==10||!integer(r.wall,100)||!integer(r.falls,1e6)||!integer(r.ticks,1e8))return;
 return {wave:r.wave,won:r.won,wall:r.wall,falls:r.falls,ticks:r.ticks};
}
export function compareChallenge(a:ChallengeScore,b:ChallengeScore){return Number(b.won)-Number(a.won)||b.wave-a.wave||b.wall-a.wall||a.falls-b.falls||(a.won?a.ticks-b.ticks:0);}
export function readChallengeRecords(raw:string|null):ChallengeRecord[]{
 try{const v=JSON.parse(raw??'null');if(v?.version!==1||!Array.isArray(v.records))return [];
  const rows:ChallengeRecord[]=[];for(const r of v.records.slice(0,FRIEND_CHALLENGE_LIMIT)){const spec=parseChallenge(r?.code),s=parseChallengeScore(r?.score);
   if(spec&&s&&integer(r.at,253402300799999)&&!rows.some(x=>x.code===r.code))rows.push({code:challengeCode(spec),score:s,at:r.at});}
  return rows.sort((a,b)=>b.at-a.at);
 }catch{return [];}
}
export function recordChallenge(rows:ChallengeRecord[],code:string,score:ChallengeScore,at:number){
 if(!parseChallenge(code)||!parseChallengeScore(score)||!integer(at,253402300799999))return rows;
 const prev=rows.find(r=>r.code===code);if(prev&&compareChallenge(prev.score,score)<=0)return rows;
 return [{code,score,at},...rows.filter(r=>r.code!==code)].sort((a,b)=>b.at-a.at).slice(0,FRIEND_CHALLENGE_LIMIT);
}
