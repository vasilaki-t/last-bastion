import { describe, expect, it } from 'vitest';
import { content, validateContent } from '@lb/content';
import { addXp, canLearn, heroStats, newHero, runGame } from '../src/model';

describe('content', () => {
  it('passes validation (20 items, 4 abilities per hero, per-level arrays)', () => {
    expect(validateContent()).toEqual([]);
  });
});

describe('GDD-4.3 hero progression', () => {
  it('starts at level 1 with Q learned', () => {
    const h = newHero(content.heroes.warrior!);
    expect(h.level).toBe(1);
    expect(h.skills.Q).toBe(1);
  });
  it('ultimate unlocks at level 6, normal ability level 2 needs hero level 3', () => {
    const h = newHero(content.heroes.mage!);
    expect(canLearn(h, 'R')).toBe(false);
    h.level = 2; expect(canLearn(h, 'Q')).toBe(false);
    h.level = 3; expect(canLearn(h, 'Q')).toBe(true);
    h.level = 6; expect(canLearn(h, 'R')).toBe(true);
  });
  it('level 1 stats match spec 02 (728 HP, 44 damage for the warrior)', () => {
    const s = heroStats(newHero(content.heroes.warrior!));
    expect(s.hp).toBe(728);
    expect(s.damage).toBe(44);
  });
  it('xp carries over across several levels', () => {
    const h = newHero(content.heroes.archer!);
    expect(addXp(h, 60 + 182)).toBe(2); // 60 to level 2, 182 to level 3
    expect(h.level).toBe(3);
  });
});

describe('simulator', () => {
  it('is deterministic for the same seed', () => {
    const st = content.strategies.find(s => s.id === 'random')!;
    expect(runGame('mage', st, 42)).toEqual(runGame('mage', st, 42));
  });
});
