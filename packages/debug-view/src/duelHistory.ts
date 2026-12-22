import {ARENA_HEROES,type ArenaHero} from './arena';
import {readDuelReplay,outcome,type DuelReplay,type ReplayTrace} from './friendlyReplay';
import type {PracticeLevel} from './friendlyPractice';
export const FRIENDLY_HISTORY_KEY='lb_friendly_duel_v1',PRACTICE_HISTORY_KEY='lb_practice_duel_v1',DUEL_HISTORY_LIMIT=50;
export type DuelHistoryEntry={gid:string;hero:ArenaHero;opponent:ArenaHero;result:'win'|'loss'|'draw';rounds:number;at:number;replay?:DuelReplay;level?:PracticeLevel};
const id=(x:unknown):x is ArenaHero=>typeof x==='string'&&Object.hasOwn(ARENA_HEROES,x);
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function validRecordReplay(row:DuelHistoryEntry):ReplayTrace|undefined{
 const trace=readDuelReplay(row.replay);if(!trace)return;
 const side=trace.replay.side,end=trace.states.at(-1)!;
 if(end.players[side].hero!==row.hero||end.players[1-side].hero!==row.opponent||outcome(end,side)!==row.result||end.round!==row.rounds)return;
 return trace;
}
/** Strict portable backup validation. No unknown metadata, salts, or peer IDs.
 * Old summary records without replays remain valid. */
export function parseDuelHistory(raw:string|null,practice=false):DuelHistoryEntry[]|null{
 if(raw===null)return [];
 try{
  const v:unknown=JSON.parse(raw);if(!Array.isArray(v)||v.length>DUEL_HISTORY_LIMIT)return null;
  const seen=new Set<string>(),out:DuelHistoryEntry[]=[];
  for(const r of v){
   if(!object(r)||typeof r.gid!=='string'||!/^[a-zA-Z0-9_-]{4,96}$/.test(r.gid)||seen.has(r.gid)||!id(r.hero)||!id(r.opponent)||!['win','loss','draw'].includes(String(r.result))||!Number.isInteger(r.rounds)||(r.rounds as number)<1||(r.rounds as number)>30||typeof r.at!=='number'||!Number.isSafeInteger(r.at)||r.at<0||r.at>253402300799999)return null;
   const row:DuelHistoryEntry={gid:r.gid,hero:r.hero,opponent:r.opponent,result:r.result as DuelHistoryEntry['result'],rounds:r.rounds as number,at:r.at};
   if(practice){if(r.level!=='novice'&&r.level!=='tactician')return null;row.level=r.level;}
   if(r.replay!==undefined){row.replay=r.replay as DuelReplay;const tr=validRecordReplay(row);if(!tr||practice&&tr.replay.side!==0)return null;row.replay=tr.replay;}
   seen.add(row.gid);out.push(row);
  }
  return out;
 }catch{return null;}
}
/** Same duel ID counted once. Keep local side and result, especially when the
 * second device was used by the opponent. Enrich compatible old summaries. */
export function mergeDuelHistory(local:DuelHistoryEntry[],incoming:DuelHistoryEntry[]):DuelHistoryEntry[]{
 const merged=new Map(local.map(x=>[x.gid,x]));
 for(const row of incoming){const own=merged.get(row.gid);if(!own)merged.set(row.gid,row);else if(!own.replay&&row.replay&&own.hero===row.hero&&own.opponent===row.opponent&&own.result===row.result&&own.rounds===row.rounds&&own.level===row.level)merged.set(row.gid,{...own,replay:row.replay});}
 return [...merged.values()].sort((a,b)=>b.at-a.at||a.gid.localeCompare(b.gid)).slice(0,DUEL_HISTORY_LIMIT);
}
