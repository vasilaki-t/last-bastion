import {allowed,canAim,duelTurn,type ArenaAction,type ArenaHero,type ArenaProgress} from './arena';
export type PracticeForecast={action:ArenaAction;cell?:number;hp:number;enemyHp:number;stamina:number;enemyStamina:number;cooldown:number;dragonTurns:number;log:string;gap:number;status:'active'|'won'|'lost'|'draw'};
const actions:ArenaAction[]=['advance','retreat','quick','heavy','guard','skill'];
/** Exact one-turn forecast for unranked practice only. Never modifies the profile. */
export function practiceForecast(hero:ArenaHero,p:ArenaProgress):PracticeForecast[]{
 const f=p.fight;if(!f||f.status!=='active'||f.replay===undefined||f.cup||f.gauntlet)return [];
 const rows:PracticeForecast[]=[];
 for(const action of actions){
  if(!allowed(hero,p,action))continue;
  const cells=hero==='lera'&&action==='skill'?Array.from({length:7},(_,cell)=>cell).filter(cell=>canAim(p,cell)):[undefined];
  for(const cell of cells){
   const n=duelTurn(hero,p,action,cell).fight;if(!n||n===f)continue;
   rows.push({action,...(cell===undefined?{}:{cell}),hp:n.hp,enemyHp:n.enemyHp,stamina:n.stamina,enemyStamina:n.enemyStamina,cooldown:n.cooldown??0,dragonTurns:n.dragon?.turns??0,log:n.log,gap:n.e-n.p,status:n.status});
  }
 }return rows;
}
