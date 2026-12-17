// Attack elements: fire burns, poison lingers, ice slows, frost may freeze; heroes get them from items or nature.
import { describe, expect, it } from 'vitest';
import { Game, ELEMENTS } from '../src/index';

function duel(hero: string, item?: string) {
  const g = new Game(2, hero), w = g.w, h = g.heroId;
  if (item) { g.hero.items.push(item); g.syncHero(false); }
  w.x[h] = 40; w.y[h] = 40;
  const e = g.spawnEnemyAt('raider', 41.2, 40); w.hp[e] = w.maxHp[e] = 1e6; w.speed[e] = 0; w.dmg[e] = 0; g.refreshGrid();
  return { g, w, h, e };
}
describe('attack elements', () => {
  it('heroes take their element from nature or from the last elemental item', () => {
    expect(ELEMENTS[new Game(1, 'lera').elemOf[new Game(1, 'lera').heroId]]).toBe('fire');
    const { g, h } = duel('warrior', 'venom_dagger');
    expect(ELEMENTS[g.elemOf[h]]).toBe('poison');
  });
  it('fire keeps burning after the hit, poison lingers longer', () => {
    for (const [item, check] of [['ember_sword', 'burning'], ['venom_dagger', 'poisoned']] as const) {
      const { g, w, e } = duel('warrior', item);
      let seen = false; for (let i = 0; i < 60 && !seen; i++) { g.step(); if (g[check](e)) seen = true; }
      expect(seen).toBe(true);
      const hp = w.hp[e]; w.x[g.heroId] = 0; w.y[g.heroId] = 0; // walk away: the effect still ticks
      for (let i = 0; i < 10; i++) g.step();
      expect(w.hp[e]).toBeLessThan(hp);
    }
  });
  it('ice slows the target', () => {
    const { g, w, e } = duel('warrior', 'chill_wand');
    let slowed = false; for (let i = 0; i < 60 && !slowed; i++) { g.step(); if (w.slowT[e] > 0) slowed = true; }
    expect(slowed).toBe(true);
  });
  it('enemies carry elements too: a warlock burns the hero', () => {
    const g = new Game(3, 'warrior'), w = g.w, h = g.heroId; w.x[h] = 40; w.y[h] = 40; w.dmg[h] = 0; w.maxHp[h] = w.hp[h] = 1e6;
    const e = g.spawnEnemyAt('warlock', 44, 40); w.speed[e] = 0; g.refreshGrid();
    let burnt = false; for (let i = 0; i < 200 && !burnt; i++) { g.step(); if (g.burning(h)) burnt = true; }
    expect(burnt).toBe(true);
  });
});
