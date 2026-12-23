import {Game,RETURN_CHANNEL,type Command,type GameEvent} from '@lb/core';
import {terrainPath} from '../../core/src/terrainPath';
import {farm} from '@lb/content';
export type FarmReturnPlan={method:'scroll'|'walk';reason:'wave'|'danger'|'interrupted';x:number;y:number};
export function farmDefenseDestination(g:Game){const w=g.w,b=g.bastionId,h=g.heroId,dx=g.farm.x-w.x[b],dy=g.farm.y-w.y[b],len=Math.hypot(dx,dy)||1,d=w.r[b]+w.r[h]+1.5;return{x:w.x[b]+dx/len*d,y:w.y[b]+dy/len*d};}
export function farmWatchEligible(g:Game){return g.playerCount===1&&!g.academy&&!g.expedition?.friendChallenge&&g.state==='playing'&&!g.farmLocked&&!g.returnAt&&g.onFarm();}
export function farmWalkLead(g:Game){const w=g.w,h=g.heroId,from={x:w.x[h],y:w.y[h]},to=farmDefenseDestination(g),path=terrainPath(g.c.map,from,to,w.r[h],true);let d=0,p=from;for(const q of path){d+=Math.hypot(q.x-p.x,q.y-p.y);p=q;}if(!path.length)d=Math.hypot(to.x-from.x,to.y-from.y)*1.5;return Math.ceil(d/Math.max(.8,w.speed[h])*1.2+3);}
/** One player-armed return only. Never farms or spends automatically by default. */
export class FarmWatchIntent{
 private pending:{game:Game;wave:number;scroll:boolean;lead:number;at:number;channel:boolean;started:boolean}|null=null;
 active(g:Game){return this.pending?.game===g;}
 channel(g:Game){return !!this.pending?.channel&&this.pending.game===g;}
 cancel(){this.pending=null;}
 arm(g:Game,scroll:boolean){if(!farmWatchEligible(g))return false;this.pending={game:g,wave:g.wave,scroll,lead:farmWalkLead(g),at:g.tick,channel:false,started:false};return true;}
 beginChannel(g:Game){this.pending={game:g,wave:g.wave,scroll:true,lead:0,at:g.tick,channel:true,started:false};}
 onCommand(c:Command){const p=this.pending;if(!p)return;
  if(p.channel){if(c.t==='holdPosition'&&c.on||c.t==='moveTo'||c.t==='attack'||c.t==='cast'||c.t==='dodge'||c.t==='returnScroll'||c.t==='use'||c.t==='move'&&!!(c.dx||c.dy))this.cancel();return;}
  // Player may still attack and cast while farming. Explicit travel or return
  // takes precedence; after leaving the farm circle the plan expires anyway.
  const g=p.game,inside=(x:number,y:number)=>Math.hypot(x-g.farm.x,y-g.farm.y)<=farm.radius+3;
  if(c.t==='returnScroll'||c.t==='moveTo'&&!inside(c.x,c.y)||c.t==='attack'&&(!g.w.alive[c.target]||!inside(g.w.x[c.target],g.w.y[c.target]))||c.t==='move'&&!!(c.dx||c.dy))this.cancel();
 }
 poll(g:Game,alarm:boolean):FarmReturnPlan|null{
  const p=this.pending;if(!p)return null;if(p.game!==g||g.state!=='playing'||g.farmLocked||!g.w.alive[g.heroId]){this.cancel();return null;}
  if(p.channel)return null;if(!farmWatchEligible(g)){this.cancel();return null;}
  if((g.tick-p.at)*g.dt>=1){p.lead=farmWalkLead(g);p.at=g.tick;}
  const b=g.bastionId,urgent=alarm||g.w.hp[b]<=.5*g.w.maxHp[b];
  const useScroll=p.scroll&&g.canReturnScroll(),lead=useScroll?RETURN_CHANNEL+3:p.lead;
  if(!urgent&&g.wave===p.wave&&g.nextWaveIn>lead)return null;
  this.cancel();return {method:useScroll?'scroll':'walk',reason:urgent?'danger':'wave',...farmDefenseDestination(g)};
 }
 onEvents(g:Game,events:readonly GameEvent[]):FarmReturnPlan|null{
  const p=this.pending;if(!p?.channel)return null;if(p.game!==g||g.state!=='playing'||g.farmLocked||!g.w.alive[g.heroId]){this.cancel();return null;}
  for(const e of events){if(e.t==='returnStarted')p.started=true;if(e.t==='returnArrived'||e.t==='heroDied'){this.cancel();return null;}if(e.t==='returnCancelled'){this.cancel();return g.onFarm()?{method:'walk',reason:'interrupted',...farmDefenseDestination(g)}:null;}}
  if(!g.returnAt){this.cancel();return g.onFarm()?{method:'walk',reason:'interrupted',...farmDefenseDestination(g)}:null;}return null;
 }
}
