// Splash attacks from items: nearby enemies take a share of each hit.
import { describe, expect, it } from 'vitest';
import { Game, heroStats } from '../src/index';
describe('splash', () => {
    it('an item adds splash to the hero stats', () => {
        const g = new Game(3, 'archer');
        g.hero.items.push('blast_quiver');
        const s = heroStats(g.hero);
        expect(s.splash).toBeCloseTo(0.4, 5);
        expect(s.splashRadius).toBe(2.5);
    });
    it('melee hits also damage enemies next to the target, not far ones', () => {
        const g = new Game(3, 'paladin'), w = g.w, h = g.heroId;
        g.hero.items.push('cleave_axe');
        g.syncHero(false);
        w.x[h] = 40;
        w.y[h] = 40;
        const a = g.spawnEnemyAt('plate', 41.6, 40), b = g.spawnEnemyAt('plate', 42.6, 40.8), far = g.spawnEnemyAt('plate', 40, 50);
        for (const e of [a, b, far]) {
            w.speed[e] = 0;
            w.dmg[e] = 0;
            w.hp[e] = w.maxHp[e] = 1e6;
        }
        g.refreshGrid();
        g.push({ t: 'attack', target: a });
        for (let i = 0; i < 60; i++)
            g.step();
        expect(w.hp[a]).toBeLessThan(1e6);
        expect(w.hp[b]).toBeLessThan(1e6);
        expect(w.hp[far]).toBe(1e6);
    });
});
