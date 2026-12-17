// Towers bought at the Bastion: up to four on the plaza, each with an element, damage that follows the waves.
import { describe, expect, it } from 'vitest';
import { Game, KIND } from '../src/index';

function atBastion() {
  const g = new Game(1, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
  w.x[h] = w.x[b] + w.r[b] + 1; w.y[h] = w.y[b]; g.gold = 1e7; g.step();
  return { g, w };
}
describe('towers', () => {
  it('builds up to four towers on free plaza slots, each costing more', () => {
    const { g, w } = atBastion();
    const p0 = g.towerPrice()!;
    g.push({ t: 'tower', kind: 'fire' }); g.step();
    expect(g.towersAlive()).toBe(1);
    expect(g.towerPrice()!).toBeGreaterThan(p0);
    for (const k of ['ice', 'poison', 'arrow', 'arrow'] as const) { g.push({ t: 'tower', kind: k }); g.step(); }
    expect(g.towersAlive()).toBe(4);
    const id = g.towerIds[0]; expect(w.kind[id]).toBe(KIND.summon); expect(w.speed[id]).toBe(0);
  });
  it('a tower shoots enemies in range and an upgrade makes it stronger', () => {
    const { g, w } = atBastion();
    g.push({ t: 'tower', kind: 'arrow' }); g.step();
    const t = g.towerIds[0], d0 = w.dmg[t];
    g.push({ t: 'towerUp' }); g.step();
    expect(w.dmg[t]).toBeGreaterThan(d0);
    const e = g.spawnEnemyAt('raider', w.x[t] + 6, w.y[t]); w.speed[e] = 0; w.dmg[e] = 0; w.hp[e] = w.maxHp[e] = 1e6; g.refreshGrid();
    for (let i = 0; i < 60; i++) g.step();
    expect(w.hp[e]).toBeLessThan(1e6);
  });
});
