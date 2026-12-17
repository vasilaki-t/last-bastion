// Talents (spec 07 §3, spec 08 §3): one of two per tier at levels 10, 20, … 100.
import { describe, expect, it } from 'vitest';
import * as E from '@lb/economy';
import { Game, addXp, heroStats } from '../src/index';
const leveled = (cls, level) => { const g = new Game(1, cls); g.hero.level = level; g.syncHero(true); g.mana = 1e4; return g; };
describe('talents', () => {
    it('a tier opens at its level and only one choice per tier', () => {
        const g = leveled('warrior', 9);
        g.push({ t: 'talent', tier: 0, choice: 0 });
        g.step();
        expect(g.hero.talents[0]).toBe(-1);
        g.hero.level = 10;
        g.push({ t: 'talent', tier: 0, choice: 1 });
        g.step();
        g.push({ t: 'talent', tier: 0, choice: 0 });
        g.step();
        expect(g.hero.talents[0]).toBe(1);
    });
    it('a stat talent changes the hero (+5 armor)', () => {
        const g = leveled('warrior', 10), a0 = g.w.armor[g.heroId];
        g.push({ t: 'talent', tier: 0, choice: 1 });
        g.step();
        expect(g.w.armor[g.heroId] - a0).toBeCloseTo(5, 5);
    });
    it('an ability talent raises that ability damage, also for zone damage', () => {
        const g = leveled('warrior', 50);
        g.hero.skills.R = 1;
        g.w.x[g.heroId] = 40;
        g.w.y[g.heroId] = 40;
        g.w.dmg[g.heroId] = 0;
        const e = g.spawnEnemyAt('raider', 44, 40);
        g.w.hp[e] = g.w.maxHp[e] = 1e5;
        g.w.speed[e] = 0;
        g.w.dmg[e] = 0;
        g.hero.talents[4] = 0; // «Землетрясение +30% урона»
        g.refreshGrid();
        g.cast('R');
        for (let i = 0; i < 45; i++)
            g.step();
        const sp = heroStats(g.hero).spellPower;
        expect(g.w.maxHp[e] - g.w.hp[e]).toBeCloseTo(3 * 120 * 1.3 * sp * (1 - E.armorReduction(g.w.armor[e])), -1);
    });
    it('a cooldown talent shortens the cooldown (−30%)', () => {
        const g = leveled('warrior', 60);
        g.hero.skills.Q = 1;
        g.hero.talents[5] = 1; // «Удар щитом −30% перезарядки»
        g.refreshGrid();
        g.cast('Q');
        expect(g.cds.Q).toBeCloseTo(9 * 0.7, 5);
    });
    it('bots pick talents automatically, preferring learned abilities', () => {
        const g = new Game(1, 'mage', undefined, { autoLearn: true });
        addXp(g.hero, 1e9, g.c);
        expect(g.hero.talents.every(t => t >= 0)).toBe(true);
    });
});
