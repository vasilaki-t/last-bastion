// Micro-bash: a chance per basic attack of a 0.15 s stun and +25% damage on that hit.
import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game, heroStats } from '../src/index';

describe('micro-bash', () => {
  it('every hero has a base chance (melee higher), items add to it up to the cap', () => {
    const w = new Game(1, 'warrior'), a = new Game(1, 'archer');
    expect(w.stats.bash).toBeCloseTo(content.stats.microBash.melee, 5);
    expect(a.stats.bash).toBeCloseTo(content.stats.microBash.ranged, 5);
    w.hero.items.push('skull_crusher', 'skull_crusher', 'skull_crusher');
    expect(heroStats(w.hero).bash).toBeCloseTo(content.stats.microBash.cap, 5);
  });
  it('briefly stuns the target and reports it', () => {
    const always = { ...content, stats: { ...content.stats, microBash: { ...content.stats.microBash, melee: 1, cap: 1 } } };
    const g = new Game(2, 'warrior', always), h = g.heroId;
    g.w.x[h] = 40; g.w.y[h] = 40;
    const e = g.spawnEnemyAt('raider', 41.2, 40); g.w.hp[e] = g.w.maxHp[e] = 1e5; g.w.speed[e] = 0; g.w.dmg[e] = 0; g.refreshGrid();
    let bashed = false, stunned = false;
    for (let i = 0; i < 40; i++) { g.step(); if (g.events.some(x => x.t === 'bash' && x.target === e)) bashed = true; if (g.w.stun[e] > 0) stunned = true; g.events.length = 0; }
    expect(bashed).toBe(true); expect(stunned).toBe(true);
  });
});
