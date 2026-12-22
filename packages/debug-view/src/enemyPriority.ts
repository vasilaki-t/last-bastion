import type { EnemyDef } from '@lb/content';
export type EnemyPriority='siege'|'healer';
/** Read enemy behaviors, not art or names, so map markers follow the actual fight. */
export function enemyPriority(e:EnemyDef|undefined):EnemyPriority|null{
  return e?.siege?'siege':e?.abilities?.some(a=>a.type==='heal_allies')?'healer':null;
}
