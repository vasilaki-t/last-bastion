import {Game,KIND,FLAG} from '@lb/core';
import {enemyPriority} from './enemyPriority';
export type DefenseRef={id:number;gen:number};
export type DefenseThreat=DefenseRef&{reason:'hit'|'siege'|'attacking'|'approaching';enemy:string};
/** Only existing enemies with a live line of attack or imminent approach to the wall. */
export function defenseThreat(g:Game,last?:DefenseRef|null):DefenseThreat|null{
 const w=g.w,b=g.bastionId,h=g.heroId;
 if(g.state!=='playing'||!w.alive[b]||!w.alive[h]||g.academy)return null;
 let best:DefenseThreat|null=null,score=Infinity;
 for(let id=0;id<w.n;id++){
  if(!w.alive[id]||w.kind[id]!==KIND.enemy||w.flags[id]&FLAG.neutral||g.waitingBosses.has(id))continue;
  const gap=Math.max(0,w.gap(b,id)),aimed=w.validTarget(id)===b,range=w.range[id],recent=last?.id===id&&last.gen===w.gen[id]&&(gap<=Math.max(24,range+8)||aimed);
  const def=g.c.enemies[g.enemyTypes[w.type[id]]],siege=enemyPriority(def,g.enemyRegenAura(id))==='siege';
  const inRange=aimed&&gap<=range+.75,near=gap<=Math.max(7,range+2),incoming=aimed&&gap<=range+10;
  if(!recent&&!inRange&&!near&&!incoming)continue;
  const reason=recent?'hit':siege&&(inRange||incoming||near)?'siege':inRange?'attacking':'approaching';
  const value=(recent?-120:0)+(inRange?-60:0)+(siege?-20:0)+gap+(Math.max(0,w.gap(h,id))*.035)-Math.min(12,w.dmg[id]*.015);
  if(value<score){score=value;best={id,gen:w.gen[id],reason,enemy:g.enemyTypes[w.type[id]]};}
 }
 return best;
}

/** Local player intent only; combat rules, scroll accounting and saves stay in the engine. */
export function defenseCanReturn(g:Game,last?:DefenseRef|null){
 return g.playerCount===1&&g.canReturnScroll()&&!!defenseThreat(g,last);
}
export class DefenseReturnIntent {
 private pending:{game:Game;started:boolean}|null=null;
 begin(g:Game,last?:DefenseRef|null):boolean{
  if(!defenseCanReturn(g,last))return false;
  this.pending={game:g,started:false};return true;
 }
 cancel(){this.pending=null;}
 active(g:Game){return this.pending?.game===g;}
 onCommand(c:import('@lb/core').Command){
  if(c.t==='moveTo'||c.t==='attack'||c.t==='cast'||c.t==='dodge'||c.t==='returnScroll'||c.t==='use'||c.t==='move'&&!!(c.dx||c.dy))this.cancel();
 }
 onEvents(g:Game,events:readonly import('@lb/core').GameEvent[],last?:DefenseRef|null):DefenseThreat|null{
  const p=this.pending;if(!p)return null;
  if(p.game!==g||g.state!=='playing'||!g.w.alive[g.heroId]){this.cancel();return null;}
  for(const e of events){
   if(e.t==='returnStarted')p.started=true;
   if(e.t==='returnCancelled'||e.t==='heroDied'){this.cancel();return null;}
   if(e.t==='returnArrived'){this.cancel();return p.started?defenseThreat(g,last):null;}
  }
  if(!g.returnAt)this.cancel();
  return null;
 }
}
