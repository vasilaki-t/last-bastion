import type { EnemyDef } from '@lb/content';
export type EnemyPriority='siege'|'healer';
/** Read enemy behaviors, not art or names, so map markers follow the actual fight. */
export function enemyPriority(e:EnemyDef|undefined,regenAura=false):EnemyPriority|null{
  return regenAura?'healer':e?.siege?'siege':e?.abilities?.some(a=>a.type==='heal_allies')?'healer':null;
}

/** Painted symbol bounds, before optional touch forgiveness. */
export function enemyMarkerContains(marker:{x:number;y:number;role:EnemyPriority|null;half:number},x:number,y:number){
 const dx=Math.abs(marker.x-x),dy=Math.abs(marker.y-y),r=marker.half;
 if(marker.role==='healer')return Math.hypot(dx,dy)<=r*1.115;
 if(marker.role==='siege')return dx+dy<=r*(1+.115*Math.SQRT2)&&dx<=r*1.115&&dy<=r*1.115;
 return dx<=r&&dy<=r;
}

/** Match the map's painted stack: priority enemy, post, ordinary enemy, then
 * generous post touch radius. The post list remains independently selectable. */
export const reconMarkerHalf=(canvasSize:number,displaySize:number)=>Math.max(5,4*canvasSize/Math.max(1,displaySize));
type EnemyMarker={x:number;y:number;role:EnemyPriority|null;half:number};
type PostMarker={x:number;y:number;half:number};
export function minimapContactPick<E extends EnemyMarker,P extends PostMarker>(x:number,y:number,enemies:readonly E[],posts:readonly P[],postTouchRadius:number):{kind:'enemy';marker:E}|{kind:'post';marker:P}|undefined{
 const painted=enemies.slice().reverse().filter(m=>enemyMarkerContains(m,x,y));
 const role=painted.find(m=>m.role);
 if(role)return {kind:'enemy',marker:role};
 const paintedPost=posts.slice().reverse().find(m=>Math.abs(x-m.x)+Math.abs(y-m.y)<=m.half+Math.SQRT2);
 if(paintedPost)return {kind:'post',marker:paintedPost};
 if(painted[0])return {kind:'enemy',marker:painted[0]};
 const near=posts.map(m=>({m,d:Math.hypot(x-m.x,y-m.y)})).filter(o=>o.d<=postTouchRadius).sort((a,b)=>a.d-b.d)[0];
 if(near)return {kind:'post',marker:near.m};
}
