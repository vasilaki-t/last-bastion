import { describe, expect, it } from 'vitest';
import { DRAGON_DEPLOY_RANGE, Game, KIND } from '../src/index';

function setup() {
  const g = new Game(1, 'lera');
  g.hero.skills.W = 1;
  g.mana = 1e4;
  const h = g.heroId;
  g.w.x[h] = 10; g.w.y[h] = 12;
  return { g, w: g.w, summon: () => Array.from({ length: g.w.n }, (_, i) => i).find(i => g.w.alive[i] && g.w.kind[i] === KIND.summon)! };
}
describe('Lera dragon placement', () => {
  it('keeps quick casts at the hero', () => {
    const {g, w, summon} = setup();
    expect(g.cast('W')).toBe(true);
    expect([w.x[summon()], w.y[summon()]]).toEqual([11.5, 12]);
  });
  it('places the dragon at the selected point', () => {
    const {g, w, summon} = setup();
    expect(g.cast('W', 14, 15)).toBe(true);
    expect([w.x[summon()], w.y[summon()]]).toEqual([15.5, 15]);
  });
  it('caps the selected point at the summon range', () => {
    const {g, w, summon} = setup();
    expect(g.cast('W', 100, 12)).toBe(true);
    expect(w.x[summon()]).toBe(10 + DRAGON_DEPLOY_RANGE + 1.5);
  });
  it('uses the ordinary summon for an invalid point', () => {
    const {g, w, summon} = setup();
    expect(g.cast('W', Number.NaN, 15)).toBe(true);
    expect([w.x[summon()], w.y[summon()]]).toEqual([11.5, 12]);
  });
});
