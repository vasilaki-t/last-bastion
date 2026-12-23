import {Game,KIND,FLAG,landAt,type FrontierFormation} from '@lb/core';
import {type MapDef} from '@lb/content';
import {enemyPriority} from './enemyPriority';
export type LanePoint={x:number;y:number};
export type LaneRow={index:number;id:string;next:boolean;queued:number;alive:number;bosses:number;siege:number;healers:number;target?:{id:number;gen:number;name:string};intercept?:LanePoint;order?:{formation:FrontierFormation;count:number}};
/** A dry defensive position around 24 world units from the end of the road.
 * The same authored road is drawn on the map and used by enemy pathing.
 * Selection is read-only; the usual move-to handler handles collision/path. */
export function laneIntercept(map:MapDef,index:number):LanePoint|undefined{
 const road=map.gates[index]?.road;if(!road||road.length<2)return;
 const sample=(distance:number)=>{
  let remaining=distance;
  for(let i=road.length-1;i>0;i--){const [x,y]=road[i], [px,py]=road[i-1],len=Math.hypot(px-x,py-y);if(len<.01)continue;
   if(remaining<=len)return {x:x+(px-x)*remaining/len,y:y+(py-y)*remaining/len};remaining-=len;}
  return {x:road[0][0],y:road[0][1]};
 };
 for(const d of [24,22,26,20,28,18,32]){const p=sample(d);if(landAt(map,p.x,p.y)&&Math.hypot(p.x-map.bastion.x,p.y-map.bastion.y)>map.bastion.radius+2)return p;}
 return;
}
export function laneSnapshot(g:Game):LaneRow[]{
 const forecasts=g.laneForecast(),order=g.frontierWaveOrder(),w=g.w,h=g.heroId,b=g.bastionId;
 const rows=forecasts.map((r,i):LaneRow=>({...r,index:i,alive:0,bosses:0,siege:0,healers:0,intercept:laneIntercept(g.c.map,i),...(order?.gate===i?{order:{formation:order.formation,count:order.count}}:{})})),scores=rows.map(()=>Infinity);
 for(let i=0;i<w.n;i++){
  if(!w.alive[i]||w.kind[i]!==KIND.enemy||w.flags[i]&FLAG.neutral||g.waitingBosses.has(i))continue;
  const lane=w.gate[i],row=rows[lane];if(!row)continue;row.alive++;
  const d=g.c.enemies[g.enemyTypes[w.type[i]]],role=enemyPriority(d,g.enemyRegenAura(i));
  if(role==='siege')row.siege++;if(role==='healer')row.healers++;if(w.flags[i]&FLAG.boss)row.bosses++;
  const score=w.dist(b,i)+.25*w.dist(h,i)-(role==='siege'?14:role==='healer'?9:w.flags[i]&FLAG.boss?6:0);
  if(score<scores[lane]){scores[lane]=score;row.target={id:i,gen:w.gen[i],name:d?.name??''};}
 }
 return rows;
}

export type LaneReturnResult={lane:string;target?:{id:number;gen:number;name:string};intercept?:LanePoint};
/** The selected lane, not a stale enemy entity, survives the ordinary return
 * channel. All travel after the scroll is a new normal recorded ground/attack
 * command. No extra teleport, reward or combat advantage is added. */
export function canReturnToLane(g:Game,index:number){
 if(g.playerCount!==1||g.academy||g.finalBossTotal||!g.canReturnScroll()||!Number.isInteger(index))return false;
 const row=laneSnapshot(g)[index];return !!row&&(!!row.target||!!row.intercept&&(row.next||row.queued>0));
}
export class LaneReturnIntent{
 private pending:{game:Game;index:number;started:boolean}|null=null;
 active(g:Game){return this.pending?.game===g;}
 lane(g:Game){return this.pending?.game===g?g.c.map.gates[this.pending.index]?.id:undefined;}
 cancel(){this.pending=null;}
 begin(g:Game,index:number){if(!canReturnToLane(g,index))return false;this.pending={game:g,index,started:false};return true;}
 onCommand(c:import('@lb/core').Command){if(c.t==='holdPosition'&&c.on||c.t==='moveTo'||c.t==='attack'||c.t==='cast'||c.t==='dodge'||c.t==='returnScroll'||c.t==='use'||c.t==='move'&&!!(c.dx||c.dy))this.cancel();}
 onEvents(g:Game,events:readonly import('@lb/core').GameEvent[]):LaneReturnResult|null{
  const p=this.pending;if(!p)return null;
  if(p.game!==g||g.state!=='playing'||!g.w.alive[g.heroId]){this.cancel();return null;}
  for(const e of events){
   if(e.t==='returnStarted')p.started=true;
   if(e.t==='returnCancelled'||e.t==='heroDied'){this.cancel();return null;}
   if(e.t==='returnArrived'){this.cancel();if(!p.started)return null;const row=laneSnapshot(g)[p.index];if(!row)return null;
    if(g.finalBossTotal)return {lane:row.id};
    return {lane:row.id,...(row.target?{target:row.target}:row.intercept&&(row.next||row.queued>0)?{intercept:row.intercept}:{})};
   }
  }
  if(!g.returnAt)this.cancel();return null;
 }
}

/** A lane button names a particular live enemy, not just a generic attack
 * action. Include the entity generation to reject recycled target IDs. */
export function laneActionKey(row:LaneRow):string{
 return row.target?'attack:'+row.target.id+':'+row.target.gen:row.intercept&&(row.next||row.queued>0)?'intercept':'';
}
export function laneActionMatches(row:LaneRow,key:string):boolean{
 return !!key&&laneActionKey(row)===key;
}
