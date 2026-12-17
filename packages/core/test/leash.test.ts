// A standing hero fights near the spot where it was left and walks back there afterwards.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/index';

describe('hero leash', () => {
  it('does not run after an enemy far from its spot', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId;
    w.x[h] = 30; w.y[h] = 30; g.step();
    const e = g.spawnEnemyAt('raider', 30 + 1.5 + 6 + 4, 30); w.speed[e] = 0; w.dmg[e] = 0; g.refreshGrid();
    for (let i = 0; i < 60; i++) g.step();
    expect(Math.hypot(w.x[h] - 30, w.y[h] - 30)).toBeLessThan(0.7);
  });
  it('steps out to fight a nearby enemy, then returns to its spot', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId;
    w.x[h] = 30; w.y[h] = 30; g.step();
    const e = g.spawnEnemyAt('raider', 34, 30); w.speed[e] = 0; w.dmg[e] = 0; w.hp[e] = 1; g.refreshGrid();
    for (let i = 0; i < 60; i++) g.step();
    expect(w.alive[e]).toBe(0);
    for (let i = 0; i < 60; i++) g.step();
    expect(Math.hypot(w.x[h] - 30, w.y[h] - 30)).toBeLessThan(0.7);
  });
});
