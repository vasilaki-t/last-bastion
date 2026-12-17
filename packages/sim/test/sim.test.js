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
        const h = newHero(content.heroes.warrior);
        expect(h.level).toBe(1);
        expect(h.skills.Q).toBe(1);
    });
    it('ultimate unlocks at level 6, normal ability level 2 needs hero level 4 (spec 08: 3k−2)', () => {
        const h = newHero(content.heroes.mage);
        expect(canLearn(h, 'R')).toBe(false);
        h.level = 3;
        expect(canLearn(h, 'Q')).toBe(false);
        h.level = 4;
        expect(canLearn(h, 'Q')).toBe(true);
        h.level = 6;
        expect(canLearn(h, 'R')).toBe(true);
        h.skills.R = 1;
        h.level = 19;
        expect(canLearn(h, 'R')).toBe(false);
        h.level = 20;
        expect(canLearn(h, 'R')).toBe(true);
    });
    it('level 1 stats match spec 02 (728 HP, 44 damage for the warrior)', () => {
        const s = heroStats(newHero(content.heroes.warrior));
        expect(s.hp).toBe(728);
        expect(s.damage).toBe(44);
    });
    it('xp carries over across several levels', () => {
        const h = newHero(content.heroes.archer);
        expect(addXp(h, 10 + 23)).toBe(2); // spec 08: 10 to level 2, 23 to level 3
        expect(h.level).toBe(3);
    });
});
describe('archer «Рикошет»', () => {
    it('bounces add attack damage once the passive is learned', () => {
        const h = newHero(content.heroes.archer);
        h.skills.W = 0;
        expect(heroStats(h).ricochetBounces).toBe(0);
        h.skills.W = 3;
        expect(heroStats(h).ricochetBounces).toBe(2);
    });
});
describe('simulator', () => {
    it('is deterministic for the same seed', () => {
        const st = content.strategies.find(s => s.id === 'random');
        expect(runGame('mage', st, 42)).toEqual(runGame('mage', st, 42));
    });
});
describe('levels up to 300', () => {
    it('reaches level 300 and no further; abilities go to 10, the ultimate to 5', () => {
        const h = newHero(content.heroes.warrior);
        addXp(h, 1e9);
        expect(h.level).toBe(300);
        expect(Math.max(h.skills.Q, h.skills.W, h.skills.E)).toBe(10);
        expect(h.skills.R).toBe(5);
    });
    it('spare points become +2 to the primary stat for bots once abilities are maxed', () => {
        const h = newHero(content.heroes.mage);
        addXp(h, 1e9);
        expect(h.pointStats.int).toBe(300 - 35); // 1 point at level 1 + 299 level-ups; abilities take 35
        expect(h.points).toBe(0);
    });
});
