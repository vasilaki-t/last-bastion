import {content,DIFFICULTY_IDS} from '@lb/content';
import {EXPEDITION_ROUTES,emptyBonus,type ExpeditionRouteId,type ExpeditionRun} from '@lb/core';
import {heroLeagueTrial} from './heroLeague';
type DifficultyId=typeof DIFFICULTY_IDS[number];
export const FRIEND_CHALLENGE_KEY='lb_friend_challenges_v1';
export const FRIEND_CHALLENGE_LIMIT=100;
export type FriendChallenge={version:1|2;hero:string;difficulty:DifficultyId;route:ExpeditionRouteId;seed:number};
export type ChallengeScore={wave:number;won:boolean;wall:number;falls:number;ticks:number};
export type ChallengeRecord={code:string;score:ChallengeScore;at:number};
// Curated challenges use the existing fixed v1 combat rules. All remain available;
// spotlight rotates without expiring records, combat power, or access.
export const LEAGUE_TRIALS=[
 {code:'v1.warrior.easy.meadow.925221',cup:0,ru:'Первый дозор',en:'First Watch',gold:70},
 {code:'v1.shaman.easy.winter.925221',cup:0,ru:'Северные духи',en:'Northern Spirits',gold:90},
 {code:'v1.mirra.easy.swamp.925221',cup:0,ru:'Грозовые топи',en:'Storm Marshes',gold:85},
 {code:'v1.archer.easy.ash.925221',cup:0,ru:'Огненный рубеж',en:'Ember Frontier',gold:85},
 {code:'v1.assassin.normal.desert.925221',cup:1,ru:'Тень барханов',en:'Dune Shadow',gold:85},
 {code:'v1.mage.normal.sunken.925221',cup:1,ru:'Магия мостов',en:'Bridge Magic',gold:80},
 {code:'v1.paladin.normal.swamp.925221',cup:1,ru:'Последний щит',en:'Last Shield',gold:85},
 {code:'v1.sokol.normal.meadow.925221',cup:1,ru:'Стальной сокол',en:'Steel Falcon',gold:80},
 {code:'v1.frostwitch.hard.sunken.925221',cup:2,ru:'Ледяная цитадель',en:'Frozen Citadel',gold:75},
 {code:'v1.roma.hard.winter.925225',cup:2,ru:'Крюк на перевале',en:'Hook at the Pass',gold:85},
 {code:'v1.lera.hard.ash.925221',cup:2,ru:'Зов дракона',en:'Dragon Call',gold:75},
 {code:'v1.engineer.hard.desert.925221',cup:2,ru:'Крепость в песках',en:'Sand Fortress',gold:95},
] as const;
export function leagueTrial(code:string){return LEAGUE_TRIALS.find(t=>t.code===code);}
export function leagueMedal(code:string,score:ChallengeScore|undefined){
 const t=leagueTrial(code);if(!t||!score)return 0;
 return score.won?(score.wall>=t.gold?3:2):score.wave>=7?1:0;
}
export function leagueProgress(rows:ChallengeRecord[]){return LEAGUE_TRIALS.map(t=>leagueMedal(t.code,rows.find(r=>r.code===t.code)?.score));}
export function leagueSpotlight(now:number){const week=Math.floor((now-Date.UTC(2026,11,21))/604800000);return LEAGUE_TRIALS[((week%LEAGUE_TRIALS.length)+LEAGUE_TRIALS.length)%LEAGUE_TRIALS.length];}

const integer=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=max;
export function parseChallenge(raw:unknown):FriendChallenge|undefined{
 if(typeof raw!=='string'||raw.length>80)return;
 const m=/^v([12])\.([a-z]+)\.(easy|normal|hard|hell)\.(meadow|winter|ash|swamp|desert|sunken|crystal)\.(0|[1-9][0-9]{0,8})$/.exec(raw);
 if(!m||!Object.hasOwn(content.heroes,m[2])||!DIFFICULTY_IDS.some(x=>x===m[3])||!EXPEDITION_ROUTES.some(x=>x.id===m[4]))return;
 const seed=Number(m[5]);if(!integer(seed,999999999))return;
 return {version:Number(m[1]) as 1|2,hero:m[2],difficulty:m[3] as DifficultyId,route:m[4] as ExpeditionRouteId,seed};
}
export function challengeCode(c:FriendChallenge){return `v${c.version}.${c.hero}.${c.difficulty}.${c.route}.${c.seed}`;}
export function challengeId(c:FriendChallenge){return 'ch'+c.version+c.hero+c.difficulty+c.route+c.seed.toString(36);}
export function challengeRun(c:FriendChallenge):ExpeditionRun{
 // Challenge v1 freezes the solo v14 roster, zero permanent stats and paid TP belt.
 return {id:challengeId(c),bonus:[emptyBonus()],route:c.route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,friendChallenge:c.version,...(c.version===2?{heroBalance:1 as const,...(c.difficulty==='hell'?{hellBalance:1 as const}:{regionalBalance:1 as const})}:{})};
}
export function challengeSpecFromRun(seed:number,hero:string,difficulty:string,expedition:ExpeditionRun|undefined):FriendChallenge|undefined{
 if(!expedition?.friendChallenge)return;
 const c=parseChallenge(`v${expedition.friendChallenge}.${hero}.${difficulty}.${expedition.route}.${seed}`);
 if(!c||challengeId(c)!==expedition.id||expedition.contract||expedition.hellCurve||expedition.bossHunt||expedition.frontierOrders||(c.version===2?(expedition.heroBalance!==1||(c.difficulty==='hell'?expedition.hellBalance!==1||!!expedition.regionalBalance:expedition.regionalBalance!==1||!!expedition.hellBalance)):!!expedition.heroBalance||!!expedition.regionalBalance||!!expedition.hellBalance)||expedition.bonus.length!==1||Object.values(expedition.bonus[0]).some(x=>x!==0))return;
 return c;
}
export function challengeResultCode(c:FriendChallenge,s:ChallengeScore){return `${challengeCode(c)}.r.${s.wave}.${Number(s.won)}.${s.wall}.${s.falls}.${s.ticks}`;}
export function parseChallengeResult(raw:unknown){
 if(typeof raw!=='string'||raw.length>150)return;
 const m=/^(v[12]\.[a-z]+\.(?:easy|normal|hard|hell)\.(?:meadow|winter|ash|swamp|desert|sunken|crystal)\.(?:0|[1-9][0-9]{0,8}))\.r\.(0|[1-9][0-9]?)\.([01])\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,6})\.(0|[1-9][0-9]{0,8})$/.exec(raw);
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
 const merged=[{code,score,at},...rows.filter(r=>r.code!==code)].sort((a,b)=>b.at-a.at);
 const curated=merged.filter(r=>leagueTrial(r.code)||heroLeagueTrial(r.code)),ordinary=merged.filter(r=>!leagueTrial(r.code)&&!heroLeagueTrial(r.code));
 return [...curated,...ordinary.slice(0,FRIEND_CHALLENGE_LIMIT-curated.length)].sort((a,b)=>b.at-a.at);
}
