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

describe('neutral camp', () => {
  it('guards appear at the camp, ignore far heroes, and clearing them pays gold and a buff', () => {
    const g = new Game(3, 'warrior'), w = g.w, cp = g.camp!;
    g.step();
    expect(g.campAlive()).toBe(3);
    const guards: number[] = []; for (let i = 0; i < w.n; i++) if (w.alive[i] && (w.flags[i] & 8)) guards.push(i);
    for (let i = 0; i < 40; i++) g.step();
    for (const id of guards) expect(Math.hypot(w.x[id] - cp.x, w.y[id] - cp.y)).toBeLessThan(cp.radius); // nobody to fight: they stay
    expect(g.enemyCountAlive()).toBe(0); // guards are not part of a wave
    const gold0 = g.gold;
    for (const id of guards) g.damage(id, 1e9, g.heroId);
    g.step();
    expect(g.campAlive()).toBe(0);
    expect(g.gold).toBeGreaterThan(gold0);
    expect(g.campBuffT).toBeGreaterThan(50);
  });
});

describe('leash after a dash', () => {
  it('a hero that dashed stays at the new spot instead of walking back', () => {
    const g = new Game(5, 'lancer'), w = g.w, h = g.heroId;
    g.hero.skills.Q = 1; g.syncHero(true); g.mana = 1e4;
    w.x[h] = 30; w.y[h] = 30; g.facing = { x: 1, y: 0 }; g.step();
    g.cast('Q'); for (let i = 0; i < 80; i++) g.step();
    expect(w.x[h]).toBeGreaterThan(34);
  });
});
