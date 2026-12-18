import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { xpToNext } from '@lb/economy';
import { Game, addXp, canLearn, heroStats, learn, skillsMaxed } from '../src/index';

function atLastRank() {
  const g = new Game(17, 'warrior', undefined, { chapter: 2 });
  const h = g.hero;
  h.level = 80;
  for (const a of h.def.abilities) h.skills[a.key] = a.maxLevel;
  h.skills.R--;
  g.gold = 1000000;
  const altar = g.c.map.shops.find(s => s.id === 'xp_altar')!;
  g.w.x[g.heroId] = altar.x; g.w.y[g.heroId] = altar.y;
  return g;
}

describe('attribute growth after skill mastery', () => {
  it('keeps manual allocation when the final rank is still locked', () => {
    const h = atLastRank().hero; h.level--;
    expect(canLearn(h, 'R')).toBe(false);
    expect(skillsMaxed(h)).toBe(false);
    addXp(h, xpToNext(h.level));
    expect(h.points).toBe(2);
    expect(learn(h, 'R')).toBe(true);
    expect(h.points).toBe(1);
    expect(h.masteryLevels ?? 0).toBe(0);
    addXp(h, xpToNext(h.level));
    expect(h.masteryLevels).toBe(1);
    expect(h.points).toBe(1);
  });
  it('spends the last point only once and applies a book to all three attributes', () => {
    const g = atLastRank(), h = g.hero;
    g.push({ t: 'learn', key: 'R' }); g.step();
    expect(skillsMaxed(h)).toBe(true);
    expect(h.points).toBe(0);
    expect(h.masteryLevels ?? 0).toBe(0);
    expect(g.buyBook('book_xp')).toBe(true);
    expect(h.level).toBe(82);
    expect(h.points).toBe(0);
    expect(h.masteryLevels).toBe(2);
    const base = heroStats({ ...h, masteryLevels: 0 });
    for (const stat of ['str', 'agi', 'int'] as const) expect(g.stats[stat] - base[stat]).toBeCloseTo(2);
    expect(g.stats.hp - base.hp).toBeCloseTo(2 * content.stats.perStr.hp);
    expect(g.stats.maxMana - base.maxMana).toBeCloseTo(2 * content.stats.perInt.mana);
    expect(g.events.filter(e => e.t === 'levelUp' && e.attributesRaised)).toHaveLength(2);
    const carry = JSON.parse(JSON.stringify(g.carryOut()));
    for (let i = 0; i < 2; i++) {
      const loaded = new Game(18, 'warrior', undefined, { chapter: 3, carry });
      loaded.syncHero(false); loaded.syncHero(false);
      expect(loaded.stats).toEqual(g.stats);
      expect(loaded.hero.masteryLevels).toBe(2);
    }
  });
  it('respects the cap and awards nothing for XP below a threshold', () => {
    const h = atLastRank().hero;
    learn(h, 'R'); h.level = content.stats.maxLevel - 1;
    expect(addXp(h, 1)).toBe(0);
    expect(addXp(h, 1e9)).toBe(1);
    expect(addXp(h, 1e9)).toBe(0);
    expect(h.masteryLevels).toBe(1);
    expect(h.points).toBe(0);
  });
  it('replays older manual choices only through the migration tick', () => {
    const g = atLastRank();
    learn(g.hero, 'R'); g.legacyThroughTick = 1;
    g.push({ t: 'buyBook', id: 'book_xp' }); g.step();
    expect(g.hero.points).toBe(2);
    g.push({ t: 'pointToStat', stat: 'int' });
    g.push({ t: 'buyBook', id: 'book_xp' }); g.step();
    expect(g.hero.pointStats.int).toBe(1);
    expect(g.hero.points).toBe(1);
    expect(g.hero.masteryLevels).toBe(2);
  });
});
