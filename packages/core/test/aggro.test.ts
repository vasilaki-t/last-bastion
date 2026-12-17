// Enemies put the hero first when the hero is nearer than what they are attacking.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/index';

describe('enemy targeting', () => {
  it('an enemy hitting the Bastion turns on the hero who comes closer', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.x[h] = 30; w.y[h] = 30; w.dmg[h] = 0; w.dmg[b] = 0;
    const r = w.r[b], e = g.spawnEnemyAt('raider', 0, r + 1.5); g.refreshGrid();
    for (let i = 0; i < 20; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
    w.x[h] = w.x[e] + 0.5; w.y[h] = w.y[e] + 1.2; // hero steps in right next to it
    for (let i = 0; i < 3; i++) g.step();
    expect(w.validTarget(e)).toBe(h);
  });
  it('a far-away hero does not pull enemies off the Bastion', () => {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
    w.x[h] = 30; w.y[h] = 30; w.dmg[h] = 0; w.dmg[b] = 0;
    const e = g.spawnEnemyAt('raider', 0, w.r[b] + 1.5); g.refreshGrid();
    for (let i = 0; i < 20; i++) g.step();
    expect(w.validTarget(e)).toBe(b);
  });
});
