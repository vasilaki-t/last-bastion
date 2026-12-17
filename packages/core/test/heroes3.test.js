// 07-D heroes 7–12: every active ability casts and has an observable effect.
import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game, KIND } from '../src/index';
const NEW = ['berserk', 'shaman', 'engineer', 'druid', 'huntress', 'chronist'];
const summons = (g) => { let k = 0; for (let i = 0; i < g.w.n; i++)
    if (g.w.alive[i] && g.w.kind[i] === KIND.summon)
        k++; return k; };
describe('07-D heroes', () => {
    it('there are 15 heroes, each with 4 abilities and 10 talent tiers', () => {
        expect(Object.keys(content.heroes).length).toBe(15);
        for (const id of NEW) {
            expect(content.heroes[id].abilities.length).toBe(4);
            expect(content.heroes[id].talents.length).toBe(10);
        }
    });
    for (const id of NEW)
        for (const key of ['Q', 'W', 'E', 'R']) {
            const a = content.heroes[id].abilities.find(x => x.key === key);
            if (!a.effects)
                continue;
            it(`${id} ${key} (${a.id}) has an effect`, () => {
                const g = new Game(1, id);
                g.hero.skills[key] = 1;
                g.hero.level = 30;
                g.syncHero(true);
                g.mana = 1e4;
                const h = g.heroId;
                g.w.x[h] = 40;
                g.w.y[h] = 40;
                g.w.dmg[h] = 0;
                g.facing = { x: 1, y: 0 };
                g.w.hp[h] = g.w.maxHp[h] * 0.5;
                g.w.hp[g.bastionId] = 2000;
                const es = [[3, 0], [4, 1], [5, -1]].map(([dx, dy]) => { const e = g.spawnEnemyAt('raider', 40 + dx, 40 + dy); g.w.hp[e] = g.w.maxHp[e] = 1e5; g.w.speed[e] = 0; g.w.dmg[e] = 0; return e; });
                g.refreshGrid();
                const before = { s: summons(g), hp: g.w.hp[h], b: g.w.hp[g.bastionId] };
                expect(g.cast(key)).toBe(true);
                for (let i = 0; i < 30; i++)
                    g.step();
                const hurt = es.some(e => g.w.hp[e] < 1e5), cc = es.some(e => g.w.stun[e] > 0 || g.w.slowT[e] > 0);
                const effect = hurt || cc || summons(g) > before.s || g.buff.t > 0 || g.shield > 0 || g.w.hp[h] > before.hp + 20 || g.w.hp[g.bastionId] > before.b || g.markedEnemy() >= 0;
                expect(effect).toBe(true);
            });
        }
    it('chain lightning hits several enemies', () => {
        const g = new Game(1, 'shaman');
        g.hero.skills.Q = 1;
        g.mana = 1e4;
        const h = g.heroId;
        g.w.x[h] = 40;
        g.w.y[h] = 40;
        g.w.dmg[h] = 0;
        const es = [[3, 0], [6, 0], [9, 0]].map(([dx, dy]) => { const e = g.spawnEnemyAt('raider', 40 + dx, 40 + dy); g.w.hp[e] = g.w.maxHp[e] = 1e5; return e; });
        g.refreshGrid();
        g.cast('Q');
        expect(es.filter(e => g.w.hp[e] < 1e5).length).toBe(3);
    });
    it('the berserk frenzy speeds up attacks and running', () => {
        const g = new Game(1, 'berserk');
        g.hero.skills.R = 1;
        g.hero.level = 6;
        g.mana = 1e4;
        g.refreshGrid();
        g.cast('R');
        expect(g.buff.attackSpeed).toBeCloseTo(0.6, 5);
        expect(g.buff.move).toBe(1);
    });
});
