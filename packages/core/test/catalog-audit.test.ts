import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game, heroStats, RETURN_SCROLL, RETURN_CHANNEL } from '../src/index';

const go = (g: Game, shop: string) => {
  const p = g.c.map.shops.find(s => s.id === shop)!;
  g.w.x[g.heroId] = p.x; g.w.y[g.heroId] = p.y;
};
const byId = new Map(content.items.map(i => [i.id, i]));
const cost = (id: string, stack = new Set<string>()): number => {
  if (stack.has(id)) throw new Error(`Recipe cycle at ${id}`);
  const i = byId.get(id);
  if (!i) throw new Error(`Missing component ${id}`);
  const next = new Set(stack).add(id);
  return i.recipe ? i.recipe.cost + i.recipe.components.reduce((sum, p) => sum + cost(p, next), 0) : i.price!;
};

describe('catalog audit', () => {
  it('all items have unique IDs, valid recipe paths and consistent purchase and resale', () => {
    expect(byId.size).toBe(content.items.length);
    for (const item of content.items) {
      const chapter = item.chapter ?? 1, g = new Game(73, 'warrior', undefined, { chapter });
      const id = item.id, price = cost(id), gold = 1e7;
      expect(Number.isSafeInteger(price) && price > 0, id).toBe(true);
      expect(item.recipe?.components.every(p => (byId.get(p)?.chapter ?? 1) <= chapter) ?? true, id).toBe(true);
      expect([...Object.values(item.mods ?? {}), ...Object.values(item.levels?.perLevel ?? {})].every(v => Number.isFinite(v) && v >= 0), id).toBe(true);
      if (item.levels) expect(item.levels.upgradeCost.length, id).toBe(item.levels.max - 1);
      if (chapter > 1) {
        const prior = new Game(73, 'warrior', undefined, { chapter: chapter - 1 });
        prior.gold = gold; go(prior, item.shop);
        expect(prior.buy(id), id).toBe(false);
      }
      g.gold = gold; go(g, item.shop);
      const base = heroStats(g.hero);
      expect(g.buy(id), id).toBe(true);
      expect(gold - g.gold, id).toBe(price);
      const equipped = heroStats(g.hero);
      expect(Object.values(equipped).every(Number.isFinite), id).toBe(true);
      if (!item.consumable) {
        expect(g.toBackpack(0), id).toBe(true);
        expect(heroStats(g.hero), id).toEqual(base);
        expect(g.fromBackpack(0), id).toBe(true);
        expect(heroStats(g.hero), id).toEqual(equipped);
      }
      for (let lv = 1; lv < (item.levels?.max ?? 1); lv++) {
        const before = g.gold;
        expect(g.buy(id), id).toBe(true);
        expect(before - g.gold, id).toBe(item.levels!.upgradeCost[lv - 1]);
        expect(g.hero.itemLevels[id], id).toBe(lv + 1);
      }
      const value = gold - g.gold;
      expect(g.sellPrice(0), id).toBe(Math.floor(value / 2));
      expect(g.sell(0), id).toBe(true);
      expect(g.gold, id).toBe(gold - value + Math.floor(value / 2));
      expect(g.hero.itemLevels[id], id).toBeUndefined();
      expect(g.buy(id), id).toBe(true);
      expect(heroStats(g.hero), id).toEqual(equipped);
    }
  });
  it('every consumable can be used, and an unused stack sells for half the cost of the remaining charges', () => {
    for (const i of content.items.filter(x => x.consumable)) {
      const g = new Game(82, 'mage'); g.gold = 1e6; go(g, i.shop);
      for (let j=0; j<(i.stack ?? 1);j++) expect(g.buy(i.id), i.id).toBe(true);
      if (i.id === RETURN_SCROLL) { g.w.x[g.heroId] = 48; g.w.y[g.heroId] = 0; }
      const e = g.spawnEnemyAt('raider', g.w.x[g.heroId] + 2, g.w.y[g.heroId]);
      g.w.hp[e] = g.w.maxHp[e] = 1e6; g.refreshGrid();
      expect(g.use(0), i.id).toBe(true);
      if (i.id === RETURN_SCROLL) { g.w.x[e] = 0; g.run(Math.ceil(RETURN_CHANNEL / g.dt) + 1).forEach(ev => g.events.push(ev)); }
      expect(g.events.some(e1 => e1.t === 'used' && e1.item === i.id), i.id).toBe(true);
      const charges = (i.stack ?? 1) - 1;
      if (charges) expect(g.sellPrice(0), i.id).toBe(Math.floor(charges * i.price! / 2));
      else expect(g.hero.items, i.id).toEqual([]);
    }
  });
  it('old saved trades replay with their old refund but a fresh purchase no longer keeps a ghost level', () => {
    const g = new Game(9, 'warrior'); g.gold = 1e6; go(g, 'forge');
    g.itemTradeThroughTick = 10;
    expect(g.buy('duelist_blade')).toBe(true);
    expect(g.buy('duelist_blade')).toBe(true);
    expect(g.sellPrice(0)).toBe(Math.floor(cost('duelist_blade') / 2));
    expect(g.sell(0)).toBe(true);
    expect(g.hero.itemLevels.duelist_blade).toBe(2);
    g.tick = 11;
    expect(g.buy('duelist_blade')).toBe(true);
    expect(g.hero.itemLevels.duelist_blade).toBeUndefined();
  });
  it('recommendations start with an affordable item and keep goals available', () => {
    const g = new Game(5, 'warrior'); g.gold = 250;
    const recs = g.recommendations('forge', true);
    expect(recs).toHaveLength(9);
    expect(g.recipePlan(recs[0]).cost).toBeLessThanOrEqual(g.gold);
    expect(recs.some(x => x.recipe)).toBe(true);
  });
});
