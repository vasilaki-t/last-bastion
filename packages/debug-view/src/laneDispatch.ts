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
