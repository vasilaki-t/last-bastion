// 07-B heroes: Assassin, Paladin, Necromancer — one mechanics test per ability.
import { describe, expect, it } from 'vitest';
import * as E from '@lb/economy';
import { Game, KIND, heroStats } from '../src/index';
function setup(cls, skills) {
    const g = new Game(1, cls);
    Object.assign(g.hero.skills, skills);
    g.hero.level = 30;
    g.syncHero(true);
    g.mana = 1e4;
    const h = g.heroId;
    g.w.x[h] = 40;
    g.w.y[h] = 40;
    g.facing = { x: 1, y: 0 };
    const enemy = (dx, dy, hp = 1e5) => { const id = g.spawnEnemyAt('raider', 40 + dx, 40 + dy); g.w.hp[id] = g.w.maxHp[id] = hp; g.w.speed[id] = 0; g.refreshGrid(); return id; };
    const lost = (id) => g.w.maxHp[id] - g.w.hp[id];
    const ticks = (n) => { for (let i = 0; i < n; i++)
        g.step(); };
    return { g, h, enemy, lost, ticks };
}
const summons = (g) => { const out = []; for (let i = 0; i < g.w.n; i++)
    if (g.w.alive[i] && g.w.kind[i] === KIND.summon)
        out.push(i); return out; };
describe('Assassin «Тень»', () => {
    it('Q Удар в спину: the next attack deals ×2', () => {
        const { g, h, enemy, ticks } = setup('assassin', { Q: 1 });
        const e = enemy(1.2, 0);
        g.w.dmg[e] = 0;
        g.cast('Q');
        g.events.length = 0;
        ticks(30);
        const hits = g.events.filter(x => x.t === 'damage' && x.source === h && x.target === e).map(x => x.t === 'damage' ? x.amount : 0);
        expect(hits[0] / hits[1]).toBeCloseTo(2, 0);
    });
    it('W Метка смерти: the marked enemy takes +20% damage', () => {
        const { g, h, enemy, lost } = setup('assassin', { W: 1 });
        const e = enemy(3, 0);
        g.cast('W');
        g.damage(e, 100, h);
        expect(lost(e)).toBeCloseTo(120 * (1 - E.armorReduction(g.w.armor[e])), 2);
    });
    it('E Шаг тени: blink and enemies lose the hero', () => {
        const { g, h, enemy, ticks } = setup('assassin', { E: 1 });
        const e = enemy(2, 0);
        g.w.dmg[h] = 0;
        ticks(5);
        g.cast('E');
        ticks(1);
        expect(g.stealthT).toBeGreaterThan(1.5);
        expect(g.w.validTarget(e)).not.toBe(h);
    });
    it('R Клоны: 2 clones with 40% of the hero damage that expire', () => {
        const { g, h, ticks } = setup('assassin', { R: 1 });
        g.cast('R');
        const s = summons(g);
        expect(s.length).toBe(2);
        expect(g.w.dmg[s[0]]).toBeCloseTo(g.w.dmg[h] * 0.4, 3);
        ticks(10 * 20 + 2);
        expect(summons(g).length).toBe(0);
    });
});
describe('Paladin «Аурелия»', () => {
    it('Q Щит веры: absorbs damage', () => {
        const { g, h } = setup('paladin', { Q: 1 });
        g.cast('Q');
        const hp = g.w.hp[h];
        g.damage(h, 50, -1);
        expect(g.w.hp[h]).toBe(hp);
        expect(g.shield).toBeGreaterThan(0);
    });
    it('W Освящённая земля: damages enemies and heals the hero', () => {
        const { g, h, enemy, lost, ticks } = setup('paladin', { W: 1 });
        const e = enemy(3, 0);
        g.w.dmg[e] = 0;
        g.w.dmg[h] = 0;
        g.w.hp[h] = 100;
        g.w.x[h] = 40;
        g.cast('W');
        ticks(40);
        expect(lost(e)).toBeGreaterThan(0);
        expect(g.w.hp[h]).toBeGreaterThan(100 + heroStats(g.hero).hpRegen * 2 + 20);
    });
    it('E Аура стойкости: passive armor for the Bastion and regen for the hero', () => {
        const { g } = setup('paladin', {});
        const r0 = heroStats(g.hero).hpRegen;
        g.hero.skills.E = 3;
        expect(heroStats(g.hero).bastionArmorAura).toBe(3);
        expect(heroStats(g.hero).hpRegen - r0).toBeCloseTo(4, 6);
    });
    it('R Божественное вмешательство: the hero and the Bastion take no damage', () => {
        const { g, h } = setup('paladin', { R: 1 });
        g.w.hp[g.bastionId] = 1000;
        g.cast('R');
        const hp = g.w.hp[h], bhp = g.w.hp[g.bastionId];
        g.damage(h, 500, -1);
        g.damage(g.bastionId, 500, -1);
        expect(g.w.hp[h]).toBe(hp);
        expect(g.w.hp[g.bastionId]).toBe(bhp);
        expect(bhp).toBe(1500);
    });
});
describe('Necromancer «Мортис»', () => {
    it('Q Поднять мёртвых: skeletons fight enemies', () => {
        const { g, enemy, lost, ticks } = setup('necromancer', { Q: 1 });
        g.w.dmg[g.heroId] = 0;
        const e = enemy(4, 0);
        g.w.dmg[e] = 0;
        g.cast('Q');
        expect(summons(g).length).toBe(2);
        ticks(80);
        expect(lost(e)).toBeGreaterThan(0);
    });
    it('W Проклятие: −3 armor and a slow on the cluster', () => {
        const { g, h, enemy, lost } = setup('necromancer', { W: 1 });
        const e = enemy(6, 0);
        g.w.armor[e] = 5;
        g.cast('W');
        g.damage(e, 100, h);
        expect(lost(e)).toBeCloseTo(100 * (1 - E.armorReduction(2)), 2);
        expect(g.w.slowT[e]).toBeGreaterThan(0);
    });
    it('E Костяное копьё: pierces through a line', () => {
        const { g, enemy, lost, ticks } = setup('necromancer', { E: 1 });
        g.w.dmg[g.heroId] = 0;
        const a = enemy(3, 0), b = enemy(7, 0);
        g.cast('E');
        ticks(15);
        expect(lost(a)).toBeGreaterThan(0);
        expect(lost(b)).toBeGreaterThan(0);
    });
    it('R Армия мёртвых: 6 skeletons', () => {
        const { g } = setup('necromancer', { R: 1 });
        g.cast('R');
        expect(summons(g).length).toBe(6);
    });
    it('enemies attack summons', () => {
        const { g, ticks } = setup('necromancer', { Q: 1 });
        g.cast('Q');
        const s = summons(g)[0];
        const e = g.spawnEnemyAt('raider', g.w.x[s] + 1, g.w.y[s]);
        g.refreshGrid();
        const hp = g.w.hp[s];
        g.w.x[g.heroId] = 70;
        ticks(40);
        expect(g.w.hp[s] < hp || !g.w.alive[s]).toBe(true);
        void e;
    });
});
