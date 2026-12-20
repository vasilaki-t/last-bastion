import type { EnemyDef } from './index';

export const BOSS_VARIANT_IDS: readonly string[] = ['siege_breaker','bog_matron','storm_regent'];

/** Pick a variant without advancing the run's RNG or changing the canonical boss/schedule. */
export function pickBossVariant(base: string, chapter: number, wave: number, final: boolean, seed: number, enemies: Record<string, EnemyDef>): string {
  const roll = ((seed ^ Math.imul(wave, 0x85ebca6b) ^ chapter) >>> 0) % 3;
  const replacement = base === 'guardian' && (chapter === 2 || roll === 0) ? 'siege_breaker'
    : base === 'swarm_queen' && (chapter === 4 || roll === 1) ? 'bog_matron'
    : base === 'rift_lord' && (chapter === 5 || roll === 2) ? 'storm_regent'
    : final && base === 'frost_titan' && chapter <= 3 ? 'siege_breaker'
    : final && base === 'void_herald' && chapter === 4 ? 'bog_matron'
    : final && base === 'void_herald' && chapter === 5 ? 'storm_regent'
    : undefined;
  return replacement && enemies[replacement]?.boss ? replacement : base;
}
