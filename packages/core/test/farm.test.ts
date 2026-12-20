import { expect, it } from 'vitest';
import { chapters, content, farm } from '@lb/content';
import { Game, obstacles, roadDist } from '../src/index';

it.each(chapters.map(ch => ch.id))('chapter %i has one accessible farm away from roads and buildings', chapter => {
  const g = new Game(5, 'warrior', undefined, { chapter });
  const { x, y } = g.farm, m = g.c.map;
  expect(roadDist(m, x, y)).toBeGreaterThan(farm.radius + 3);
  expect(Math.hypot(x, y)).toBeGreaterThan(m.plazaRadius + farm.radius);
  for (const o of obstacles(m)) expect(Math.hypot(o.x - x, o.y - y)).toBeGreaterThan(o.r + farm.radius);
  const gold = g.gold;
  g.push({ t: 'moveTo', x, y });
  for (let i = 0; i < 15 * content.combat.tickRate && !g.farmClears; i++) g.step();
  const events = g.events;
  expect(g.hero.level).toBe(1);
  expect(g.w.alive[g.heroId]).toBe(1);
  expect(g.gold - gold).toBe(farm.count * farm.gold * (g.chapter.goldMult ?? 1));
  expect(events.filter(e => e.t === 'gold' && e.reason === 'kill')).toHaveLength(farm.count);
  expect(g.campBuffT).toBe(0);
  expect(g.farmCooldown).toBe(0);
  g.push({ t: 'moveTo', x: 11, y: 10 });
  g.run(10 * content.combat.tickRate);
  expect(g.nearShop()).toBe('forge');
  if (chapter === 1) {
    expect(g.buy('leather_armor')).toBe(true);
    expect(g.hero.items).toContain('leather_armor');
    g.push({ t: 'moveTo', ...m.heroSpawn });
    g.push({ t: 'callWave' });
    g.run(32 * content.combat.tickRate);
    expect(g.wave).toBe(1);
    expect(g.kills).toBeGreaterThan(farm.count);
    expect(g.state).toBe('playing');
  }
});

it('pays only once, refills once and never counts as a wave or grants the grove reward', () => {
  const g = new Game(10, 'warrior'), w = g.w, h = g.heroId, b = g.bastionId;
  g.nextWaveIn = 1000;
  const enter = () => { w.x[h] = g.farm.x; w.y[h] = g.farm.y; g.step(); };
  enter();
  expect(g.farmHome.size).toBe(farm.count);
  expect(g.enemyCountAlive()).toBe(0);
  const start = g.gold, hp = w.hp[b];
  for (const id of [...g.farmHome.keys()]) {
    g.damage(id, 500, h); expect(g.damage(id, 500, h)).toBe(0);
  }
  expect(g.gold).toBe(start + farm.count * farm.gold * (g.chapter.goldMult ?? 1));
  expect(g.campAlive()).toBe(3);
  expect(g.farmCooldown).toBe(farm.respawnSeconds);
  expect(farm.respawnSeconds).toBe(0);
  expect(g.farmHome.size).toBe(0);
  g.step(); expect(g.farmHome.size).toBe(farm.count);
  w.dmg[h] = 0;
  g.push({ t: 'moveTo', ...g.c.map.heroSpawn });
  g.run(200);
  expect(g.farmHome.size).toBe(farm.count);
  for (const id of g.farmHome.keys()) expect(w.validTarget(id)).toBe(-1);
  expect(w.hp[b]).toBe(hp);
  expect(g.enemyCountAlive()).toBe(0);
  expect(g.gold).toBe(start + farm.count * farm.gold * (g.chapter.goldMult ?? 1));
});

it('keeps failed purchases out of ownership and handles selling a recommended item', () => {
  const g = new Game(4, 'warrior');
  const id = g.hero.def.botGoals![0];
  g.gold = 0;
  expect(g.buy(id, true)).toBe(false);
  expect(g.hero.items).not.toContain(id);
  g.gold = 100000;
  expect(g.buy(id, true)).toBe(true);
  expect(g.hero.items).toContain(id);
  expect(g.sell(0, true)).toBe(true);
  expect(g.hero.items).not.toContain(id);
});

it('a new warrior can earn a sword from zero without pausing the wave clock', () => {
  const g = new Game(42, 'warrior');
  g.gold = 0;
  g.push({ t: 'moveTo', ...g.farm });
  for (let i = 0; i < 40 * content.combat.tickRate && g.farmClears < 3; i++) g.step();
  expect(g.farmClears).toBe(3);
  expect(g.gold).toBe(258);
  expect(g.nextWaveIn < content.combat.firstWaveDelay || g.wave > 0).toBe(true);
  g.push({ t: 'moveTo', x: 11, y: 10 });
  g.run(10 * content.combat.tickRate);
  expect(g.buy('iron_sword')).toBe(true);
  expect(g.hero.items).toContain('iron_sword');
});

it('does not reprice previous kills when a classic run resumes', () => {
  const g = new Game(5, 'warrior');
  g.soloGuardThroughTick = g.classicThroughTick = 2;
  g.w.x[g.heroId] = g.farm.x; g.w.y[g.heroId] = g.farm.y;
  const start = g.gold;
  g.step();
  for (const id of [...g.farmHome.keys()]) g.damage(id, 1000, g.heroId);
  expect(g.gold).toBe(start + 105);
  expect(g.farmGold).toBe(2);
  g.run(2);
  expect(g.farmGold).toBe(29);
  expect(g.gold).toBe(start + 105);
});

it('fills nine distinct recommendations per shop for every hero and map, respecting ownership', () => {
  for (const hero of Object.keys(content.heroes)) for (const ch of chapters) {
    const g = new Game(7, hero, undefined, { chapter: ch.id });
    for (const shop of ['forge', 'arcane']) {
      const items = g.recommendations(shop);
      expect(new Set(items.map(i => i.id)).size).toBe(9);
      const goals=g.equipmentRoute().filter(i=>i.shop===shop);
      if(goals.length)expect(items[0]).toBe(goals[0]);
      expect(items.every(i => i.shop === shop && (i.chapter ?? 1) <= ch.id)).toBe(true);
      g.hero.backpack.push(items[0].id);
      const next = g.recommendations(shop);
      expect(next).toHaveLength(9);
      const otherGoals=goals.filter(i=>i.id!==items[0].id);
      if(otherGoals.length)expect(next[0]).toBe(otherGoals[0]);
      expect(new Set(next.map(i=>i.id)).size).toBe(9);
      expect(next).not.toContain(items[0]);
      g.hero.backpack.pop();
    }
  }
});

it.each([false,true])('closes and evacuates the farm for the final without rewarding a free kill (coop: %s)', co=>{
  const coop=co?['warrior','mage']:undefined;
  const g=new Game(81,'warrior',undefined,{coop}),w=g.w;
  const ids=g.heroIds();
  for (const h of ids) {w.x[h]=g.farm.x;w.y[h]=g.farm.y;}
  g.step();
  const gold=g.gold, kills=g.kills, idsFarm=[...g.farmHome.keys()];
  expect(idsFarm.length).toBeGreaterThan(0);
  g.finalStage=1;
  g.step();
  expect(g.farmLocked).toBe(true);
  expect(g.farmHome.size).toBe(0);
  expect(ids.every(h=>!g.onFarm(h))).toBe(true);
  expect(g.gold).toBe(gold);expect(g.kills).toBe(kills);
  w.x[ids[0]]=g.farm.x;w.y[ids[0]]=g.farm.y;
  g.step();
  expect(g.farmHome.size).toBe(0);
});
