import { expect, it } from 'vitest';
import { content, farm } from '@lb/content';
import { Game } from '../src/index';

it('lets the hero trade at every shop on the plaza boundary and blocks remote hiring', () => {
  const g = new Game(4, 'warrior'), w = g.w, h = g.heroId;
  const { plazaRadius, shops } = g.c.map;
  for (const sign of [-1, 1]) {
    w.x[h] = sign * plazaRadius; w.y[h] = 0;
    for (const shop of [...shops.map(s => s.id), 'bastion']) expect(g.atShop(shop, true)).toBe(true);
  }
  w.x[h] = 35;
  g.gold = 5000;
  g.push({ t: 'guard' }); g.step();
  expect(g.guardId).toBe(-1);
  expect(g.gold).toBe(5000);
});

it('charges for one defender at a time, fights at the wall and allows replacement', () => {
  const g = new Game(4, 'warrior'), w = g.w;
  const hire = () => { g.push({ t: 'guard' }); g.step(); };
  g.gold = 0; hire();
  expect(g.guardId).toBe(-1);
  g.gold = g.guardPrice() * 2;
  hire(); hire();
  expect(g.gold).toBe(g.guardPrice());
  const id = g.guardId;
  expect(id).toBeGreaterThanOrEqual(0);
  const e = g.spawnEnemyAt('raider', 0, -8);
  w.hp[e] = w.maxHp[e] = 5000; // survive the bastion volley too
  g.run(5);
  expect(w.validTarget(id)).toBe(e);
  expect(w.hp[e]).toBeLessThan(w.maxHp[e]);
  w.x[e] = 40; g.step();
  expect(w.validTarget(id)).toBe(-1);
  g.damage(id, 1e8, e);
  expect(g.guardId).toBe(-1);
  hire(); expect(g.guardId).toBeGreaterThanOrEqual(0);
  expect(g.gold).toBe(0);
});

it('continues farming, preserving partial groups, and stops rewards on exit or death', () => {
  const g = new Game(4, 'warrior'), w = g.w, h = g.heroId;
  g.nextWaveIn = 1000;
  const start = g.gold;
  const enter = () => { w.x[h] = g.farm.x; w.y[h] = g.farm.y; g.step(); };
  enter();
  for (let n = 0; n < 3; n++) {
    expect(g.farmHome.size).toBe(farm.count);
    for (const id of [...g.farmHome.keys()]) g.damage(id, 1000, h);
    g.run(farm.respawnSeconds * content.combat.tickRate);
  }
  expect(g.gold - start).toBe(farm.count * (farm.gold + 2 * farm.repeatGold));
  const [first, second] = [...g.farmHome.keys()];
  g.damage(first, 1000, h);
  g.damage(second, 10, h);
  const gold = g.gold, hp = w.hp[second];
  w.x[h] = -20; g.run(120);
  expect(g.damage(second, 1000, h)).toBe(0);
  expect(w.hp[second]).toBe(hp);
  enter();
  expect(g.farmHome.size).toBe(farm.count - 1);
  g.damage(h, 1e8, second);
  g.run(150);
  expect(g.gold).toBe(gold);
  expect(g.farmClears).toBe(3);
});
