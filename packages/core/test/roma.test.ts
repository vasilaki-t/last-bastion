// Рома: the chain hook drags the first enemy on the line up to the hero and stuns it.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/index';

function setup() {
  const g = new Game(1, 'roma');
  g.hero.skills.Q = 1; g.hero.level = 10; g.syncHero(true); g.mana = 1e4;
  const h = g.heroId; g.w.x[h] = 40; g.w.y[h] = 40; g.facing = { x: 1, y: 0 };
  return { g, h };
}
describe('Рома', () => {
  it('Якорный крюк pulls the nearest enemy on the line, damages and stuns it', () => {
    const { g, h } = setup(), w = g.w;
    const near = g.spawnEnemyAt('raider', 47, 40.3), far = g.spawnEnemyAt('raider', 49.5, 40);
    for (const e of [near, far]) { w.hp[e] = w.maxHp[e] = 1e5; w.speed[e] = 0; w.dmg[e] = 0; } g.refreshGrid();
    g.cast('Q');
    expect(w.x[near] - w.x[h]).toBeLessThan(2); // dragged next to the hero
    expect(w.hp[near]).toBeLessThan(1e5);
    expect(w.stun[near]).toBeGreaterThan(0);
    expect(w.x[far]).toBeCloseTo(49.5, 5); // only the first one
    expect(g.events.some(e => e.t === 'hook' && e.target === near)).toBe(true);
  });
  it('misses when nobody is on the line', () => {
    const { g } = setup();
    g.cast('Q');
    expect(g.events.some(e => e.t === 'hook' && e.target === -1)).toBe(true);
  });
});

describe('Лера', () => {
  it('Дракончик summons a hovering ranged drake that fights for her', () => {
    const g = new Game(1, 'lera'), w = g.w, h = g.heroId;
    g.hero.skills.W = 1; g.hero.level = 10; g.syncHero(true); g.mana = 1e4;
    w.x[h] = 40; w.y[h] = 40;
    g.cast('W');
    const drakes: number[] = []; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === 3) drakes.push(i);
    expect(drakes.length).toBe(1);
    expect(w.range[drakes[0]]).toBe(5); expect(w.projSpeed[drakes[0]]).toBeGreaterThan(0);
  });
});
