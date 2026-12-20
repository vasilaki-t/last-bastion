import type { DifficultyDef } from './index';

export const DIFFICULTY_IDS = ['easy', 'normal', 'hard', 'hell'] as const;
export type DifficultyId = typeof DIFFICULTY_IDS[number];
export const WIN_TARGET: Record<DifficultyId, number> = { easy: 70, normal: 50, hard: 30, hell: 10 };
export const newDifficultyId = (id?: string): DifficultyId => DIFFICULTY_IDS.find(key => key === id) ?? 'normal';
const profile = (name:string, enemyHp:number, enemyDmg:number):DifficultyDef => ({ name, enemyHp, enemyDmg, gold:1, waveInterval:45 });

/** Starting points for a fixed ruleset, not random win rolls or dynamic difficulty. */
export const campaignDifficulty = {
  easy:profile('Лёгкий',1.05,.95),
  normal:profile('Средний',1.19,1.07),
  hard:profile('Сложный',1.54,1.34),
  hell:profile('Ад',1.82,1.62),
} satisfies Record<DifficultyId,DifficultyDef>;

/** A ten-wave expedition has far less time to build gear than a chapter. */
export const expeditionDifficulty = {
  easy:profile('Лёгкий',1.30,1.10),
  normal:profile('Средний',1.51,1.27),
  hard:profile('Сложный',1.77,1.44),
  hell:profile('Ад',2.42,1.90),
} satisfies Record<DifficultyId,DifficultyDef>;
