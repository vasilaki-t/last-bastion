import { describe, expect, it } from 'vitest';
import { chapters, content } from '@lb/content';
import { Game, KIND, FLAG } from '../src/index';

function clearWaveEnemies(g: Game) {
  const w = g.w;
  for (let i = 0; i < w.n; i++)
    if (w.alive[i] && w.kind[i] === KIND.enemy && !(w.flags[i] & FLAG.neutral)) w.remove(i);
}

describe('chapter transitions', () => {
  it.each([20, 30])('waits for the finale after %i waves, then carries the damage forward', waves => {
    const g = new Game(12, 'warrior', undefined, { waves });
    g.w.hp[g.bastionId] -= 123;
    for (let wave = 1; wave <= waves; wave++) {
      g.push({ t: 'callWave' }); g.step();
      expect(g.wave).toBe(wave);
      expect(g.w.maxHp[g.bastionId]).toBe(content.bastion.hp);
      // Fast-forward combat while keeping the real spawn queue and end conditions.
      for (let tick = 0; tick < 30 * g.c.combat.tickRate && !g.finalStage; tick++) {
        clearWaveEnemies(g); g.step();
        if (g.events.some(e => e.t === 'finalBattle')) break;
        g.events.length = 0;
      }
    }
    expect(g.state).toBe('playing');
    expect(g.finalStage).toBe(1);
    clearWaveEnemies(g); g.step();
    expect(g.state).toBe('won');
    const next = new Game(13, 'warrior', undefined, { waves, chapter: 2, carry: g.carryOut() });
    expect(next.w.hp[next.bastionId]).toBe(next.w.maxHp[next.bastionId] - 123);
  });
  it('keeps damage and paid levels, deriving HP once even after replaying a transition', () => {
    let g = new Game(1, 'warrior', undefined, { waves: 20 });
    g.gold = 1e6;
    expect(g.upgradeBastion('hp', true)).toBe(true);
    g.w.hp[g.bastionId] -= 777;
    for (const chapter of [2, 3, 4, 5]) {
      const carry = JSON.parse(JSON.stringify(g.carryOut()));
      const load = () => new Game(1, 'warrior', undefined, { chapter, carry, waves: 20 });
      const previous = g.w.maxHp[g.bastionId];
      g = load();
      const b = g.bastionId, max = g.w.maxHp[b];
      expect(max).toBeGreaterThan(previous);
      expect(max).toBeCloseTo(content.bastion.hp * (chapters[chapter - 1].dmgMult! + content.bastion.upgrades.hp));
      expect(g.w.hp[b]).toBe(max - 777);
      expect(load().w.hp[b]).toBe(max - 777);
      expect(g.bastionLevels.hp).toBe(1);
      g.push({ t: 'callWave' }); g.step();
      expect(g.w.maxHp[b]).toBe(max);
    }
  });

  it.each(chapters.map(c => c.id))('reserves one shopping window on chapter %i', chapter => {
    const g = new Game(9, 'warrior', undefined, { chapter, waves: 20 });
    const delay = content.combat.firstWaveDelay;
    expect(g.nextWaveIn).toBe(delay);
    g.push({ t: 'callWave' }); g.step();
    const state = g as unknown as { queue: unknown[] };
    state.queue.length = 0;
    clearWaveEnemies(g);
    g.nextWaveIn = g.dt;
    g.step();
    expect(g.nextWaveIn).toBe(delay);
    g.gold = 10000;
    g.push({ t: 'buy', item: 'iron_sword', plaza: true });
    g.run(delay * content.combat.tickRate - 1);
    expect(g.hero.items).toContain('iron_sword');
    expect(g.wave).toBe(1);
    expect(g.run(2).filter(e => e.t === 'waveStarted')).toHaveLength(1);
    expect(g.wave).toBe(2);
  });
  it('validates plaza commands at the moving hero and keeps desktop range checks', () => {
    const g = new Game(3, 'warrior'), h = g.heroId;
    g.gold = 10000;
    g.w.x[h] = g.c.map.plazaRadius; g.w.y[h] = 0;
    expect(g.atShop('forge')).toBe(false);
    expect(g.atShop('bastion')).toBe(false);
    g.push({ t: 'move', dx: 1, dy: 0 });
    g.push({ t: 'bastion', upgrade: 'armor', plaza: true });
    g.push({ t: 'buy', item: 'iron_sword', plaza: true });
    g.step();
    expect(g.bastionLevels.armor).toBe(1);
    expect(g.hero.items).toContain('iron_sword');
    expect(g.inPlaza()).toBe(false);
    expect(g.buy('iron_sword', true)).toBe(false);
    expect(g.upgradeBastion('hp', true)).toBe(false);
  });
});

describe('spell vamp', () => {
  it('applies exactly once per pulse across a full Rain of Arrows', () => {
    const g = new Game(7, 'archer'), w = g.w, h = g.heroId;
    g.hero.items.push('eternity_staff'); g.hero.skills.R = 1; g.hero.level = 18; g.syncHero(true);
    g.stats.hpRegen = 0; g.mana = 10000; w.dmg[h] = 0;
    w.x[h] = w.y[h] = 40; w.hp[h] -= 400;
    const hp = w.hp[h], e = g.spawnEnemyAt('raider', 48, 40);
    w.speed[e] = w.dmg[e] = 0; w.hp[e] = w.maxHp[e] = 5000; g.refreshGrid();
    expect(g.cast('R', 48, 40)).toBe(true);
    const hits = g.run(7 * g.c.combat.tickRate).filter(x => x.t === 'damage' && x.target === e && x.amount > 0);
    expect(hits.length).toBeGreaterThan(1);
    expect(w.hp[h] - hp).toBeCloseTo((5000 - w.hp[e]) * 0.05, 2);
  });
  function setup() {
    const g = new Game(5, 'warrior'), w = g.w, h = g.heroId;
    expect(g.stats.spellVamp).toBe(0);
    g.hero.items.push('eternity_staff'); g.hero.skills.Q = 1; g.syncHero(true);
    expect(g.stats.spellVamp).toBe(0.05);
    w.hp[h] -= 400;
    return { g, w, h };
  }
  it('heals once per target after mitigation, limited by remaining health', () => {
    const { g, w, h } = setup(), hp = w.hp[h];
    const a = g.spawnEnemyAt('raider', w.x[h] + 2, w.y[h]);
    const b = g.spawnEnemyAt('raider', w.x[h] - 2, w.y[h]);
    w.hp[a] = 5000; w.armor[a] = 20; w.hp[b] = 7; w.xp[b] = 0; // isolate leech from level-up HP
    g.refreshGrid();
    expect(g.cast('Q')).toBe(true);
    expect(w.hp[a]).toBeLessThan(5000);
    expect(w.hp[h] - hp).toBeCloseTo((5000 - w.hp[a] + 7) * 0.05, 3);
  });
  it('excludes misses, zero damage, attacks and procs, preserves lifesteal and caps healing', () => {
    const { g, w, h } = setup(), hp = w.hp[h];
    expect(g.cast('Q')).toBe(true);
    const e = g.spawnEnemyAt('raider', 30, 30); w.hp[e] = 5000;
    g.damage(e, 0, h, false, true); g.damage(e, 50, h); g.damage(e, 50, h, false, 'proc');
    expect(w.hp[h]).toBe(hp);
    g.stats.lifesteal = 0.1;
    const dealt = g.damage(e, 100, h);
    expect(w.hp[h] - hp).toBeCloseTo(dealt * 0.1, 3);
    w.hp[h] = w.maxHp[h] - 1;
    g.damage(e, 100, h, false, true);
    expect(w.hp[h]).toBe(w.maxHp[h]);
  });
});

it('keeps portal bosses dormant until a living hero approaches each one', () => {
  const g = new Game(17, 'warrior'), w = g.w, h = g.heroId;
  g.wave = g.lastWave;
  g.step();
  w.hp[h] = w.maxHp[h] = 1e8; // survive consecutive encounters at level one
  const bosses = [...g.waitingBosses];
  expect(bosses).toHaveLength(g.c.map.gates.length);
  const positions = () => bosses.map(i => [w.x[i], w.y[i], w.hp[i]]);
  const before = positions(), wall = w.hp[g.bastionId];
  g.gold = 5000;
  g.push({ t: 'guard' }); g.step();
  const [guard] = g.guards.keys();
  w.x[guard] = w.x[bosses[0]]; w.y[guard] = w.y[bosses[0]];
  for (const id of bosses) expect(g.damage(id, 1e9, guard)).toBe(0);
  g.run(600);
  expect(positions()).toEqual(before);
  expect(w.hp[g.bastionId]).toBe(wall);
  expect(g.state).toBe('playing');
  for (const id of bosses) {
    w.x[h] = w.x[id]; w.y[h] = w.y[id];
    expect(g.run(2).filter(e => e.t === 'bossAwake')).toHaveLength(1);
    expect(g.waitingBosses.has(id)).toBe(false);
    w.x[h] = 8; w.y[h] = 6;
    expect(g.damage(id, 1e9, h)).toBeGreaterThan(0);
  }
  g.step();
  expect(g.state).toBe('won');
});
