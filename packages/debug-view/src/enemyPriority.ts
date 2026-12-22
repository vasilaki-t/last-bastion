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
