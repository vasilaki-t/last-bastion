import { describe, expect, it } from 'vitest';
import { economy } from '@lb/content';
import * as E from '../src/index';
describe('ECO-2 wave strength', () => {
    it('enemy counts match the spec table', () => {
        expect([1, 5, 10, 20, 30].map(w => E.enemyCount(w))).toEqual([10, 11, 17, 29, 41]);
    });
    it('hp and damage multipliers', () => {
        expect(E.hpMult(1)).toBe(1);
        expect(E.hpMult(30)).toBeCloseTo(3.685, 2); // v1.5: 1.046^29
        expect(E.dmgMult(30)).toBeCloseTo(2.712, 2); // v1.1: 1.035^29
    });
    it('armor bonus every 3 waves', () => {
        expect([1, 3, 4, 10, 30].map(w => E.armorBonus(w))).toEqual([0, 0, 1, 3, 9]);
    });
});
describe('GDD-6 special waves', () => {
    it('elite on 5/15/25, boss on 10/20/30', () => {
        expect([5, 10, 15, 20, 25, 30].map(w => E.isElite(w))).toEqual([true, false, true, false, true, false]);
        expect([5, 10, 20].map(w => E.isBossWave(w))).toEqual([false, true, true]);
    });
});
describe('ECO-3 income', () => {
    it('kill gold grows and elite doubles it', () => {
        expect(E.killGold(1)).toBe(14);
        expect(E.killGold(30)).toBe(99);
        expect(E.killGold(10, 1, true)).toBe(51); // 13.9·1.07^9·2, rounded after the multiplier
    });
    it('wave bonus, early call, bosses', () => {
        expect(E.waveBonus(10)).toBe(89);
        expect(E.earlyCallBonus(12.7)).toBe(25);
        expect(E.earlyCallBonus(-3)).toBe(0);
        expect([10, 20, 30, 11].map(w => E.bossGold(w))).toEqual([600, 1500, 3000, 0]);
    });
    it('interest is 4% and capped at 10 + 8w', () => {
        expect(E.interest(500, 10)).toBe(20);
        expect(E.interest(10_000, 10)).toBe(90);
        expect(E.interest(-50, 10)).toBe(0);
    });
    it('xp curve', () => {
        expect(E.xpToNext(1)).toBe(10); // spec 08: X(L) = 10·L^1.2
        expect(E.xpToNext(10)).toBe(158);
        expect(E.killXp(1)).toBe(18);
    });
});
describe('ECO-4 prices', () => {
    it('tome at level 10 gives 25% of the level', () => {
        expect(E.tomeXp(10)).toBe(40);
        expect(E.tomePrice(10)).toBe(24);
    });
    it('tome price per level rises with level', () => {
        const perXp = (L) => E.tomePrice(L) / E.tomeXp(L);
        expect(perXp(20)).toBeGreaterThan(perXp(5));
    });
    it('stat and bastion prices escalate; bastion caps at 5 levels', () => {
        expect(E.statPrice(0)).toBe(120);
        expect(E.statPrice(10)).toBe(243);
        expect(E.bastionUpgradePrice(0)).toBe(300);
        expect(E.bastionUpgradePrice(4)).toBe(1519);
        expect(E.bastionUpgradePrice(5)).toBeNull();
        expect(E.repairPrice(10)).toBe(230);
    });
});
describe('GDD-4.1 armor', () => {
    it('10 armor reduces 37.5%, 30 armor about 64%', () => {
        expect(E.armorReduction(10)).toBeCloseTo(0.375, 3);
        expect(E.armorReduction(30)).toBeCloseTo(0.643, 2);
    });
});
describe('content is data, not code', () => {
    it('a config override changes results without touching the formulas', () => {
        const easy = JSON.parse(JSON.stringify(economy));
        easy.gold.killBase = 30;
        expect(E.killGold(1, 1, false, easy)).toBe(30);
    });
});
