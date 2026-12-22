import {beginFriendly,resolveFriendly,readDuelKit,isDuelAction,friendlyAllowed,duelStats,DUEL_ACTIONS,FRIENDLY_RULES,FRIENDLY_ROUNDS,type FriendlyDuel,type DuelKit,type Side} from './friendlyDuel';
import type {ArenaAction} from './arena';
export type ReplayRound=[ArenaAction,ArenaAction];
export type DuelReplay={rules:number;kits:[DuelKit,DuelKit];moves:ReplayRound[];side:Side};
export type ReplayTrace={replay:DuelReplay;states:FriendlyDuel[]};
/** Use only actual resolved rounds. All damage and outcome are reconstructed. */
export function readDuelReplay(raw:unknown,complete=true):ReplayTrace|undefined{
 if(!raw||typeof raw!=='object')return;
 const v=raw as Partial<DuelReplay>;
 if(v.rules!==FRIENDLY_RULES||v.side!==0&&v.side!==1||!Array.isArray(v.kits)||v.kits.length!==2||!Array.isArray(v.moves)||v.moves.length>FRIENDLY_ROUNDS||complete&&!v.moves.length)return;
 const a=readDuelKit(v.kits[0]),b=readDuelKit(v.kits[1]);if(!a||!b)return;
 const kits:[DuelKit,DuelKit]=[a,b],moves:ReplayRound[]=[];
 let current=beginFriendly(kits);const states=[current];
 for(const m of v.moves){
  if(current.winner!==null||!Array.isArray(m)||m.length!==2||!m.every(isDuelAction)||!friendlyAllowed(current,0,m[0])||!friendlyAllowed(current,1,m[1]))return;
  const pair:ReplayRound=[m[0],m[1]];current=resolveFriendly(current,pair);states.push(current);moves.push(pair);
 }
 if(complete&&current.winner===null)return;
 return {replay:{rules:FRIENDLY_RULES,kits,moves,side:v.side},states};
}
export const outcome=(s:FriendlyDuel,side:Side)=>s.winner===null?null:s.winner==='draw'?'draw':s.winner===side?'win':'loss';
export type RoundAlternative={action:ArenaAction;result:FriendlyDuel;delta:number};
/** Retrospective comparison only, against the already revealed opponent action.
 * Do not present this as an optimal move or a prediction of live opponents. */
export function roundAlternatives(trace:ReplayTrace,index:number):RoundAlternative[]{
 if(!Number.isInteger(index)||index<0||index>=trace.replay.moves.length)return [];
 const side=trace.replay.side,before=trace.states[index],actual=trace.states[index+1],pair=trace.replay.moves[index],other=(1-side) as Side;
 const margin=(s:FriendlyDuel)=>s.players[side].hp/duelStats(s.players[side]).hp-s.players[other].hp/duelStats(s.players[other]).hp;
 return DUEL_ACTIONS.filter(x=>x!==pair[side]&&friendlyAllowed(before,side,x)).map(action=>{
  const moves:ReplayRound=side===0?[action,pair[1]]:[pair[0],action],result=resolveFriendly(before,moves);
  return {action,result,delta:margin(result)-margin(actual)};
 }).sort((a,b)=>b.delta-a.delta);
}
