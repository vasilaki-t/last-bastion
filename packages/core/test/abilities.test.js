// One mechanics test per ability (spec 05, stage 2 acceptance), ids refer to spec 02 §1.
import { describe, expect, it } from 'vitest';
import * as E from '@lb/economy';
import { Game, heroStats } from '../src/index';
function setup(cls, skills) {
    const g = new Game(1, cls);
    Object.assign(g.hero.skills, skills);
    g.hero.level = 18;
    g.syncHero(true);
    g.mana = 1e4;
    const h = g.heroId;
    g.w.x[h] = 40;
    g.w.y[h] = 40;
    g.facing = { x: 1, y: 0 };
    g.w.dmg[h] = 0; // isolate ability damage from auto-attacks (passive tests restore it)
    const sp = heroStats(g.hero).spellPower;
    const enemy = (dx, dy, hp = 5000) => { const id = g.spawnEnemyAt('raider', 40 + dx, 40 + dy); g.w.hp[id] = g.w.maxHp[id] = hp; g.w.speed[id] = 0; g.w.dmg[id] = 0; g.refreshGrid(); return id; };
    const lost = (id) => g.w.maxHp[id] - g.w.hp[id];
    const ticks = (n) => { for (let i = 0; i < n; i++)
        g.step(); };
    return { g, h, sp, enemy, lost, ticks };
}
const armor0 = 1 - E.armorReduction(0);
describe('Warrior «Бранд»', () => {
    it('Q Сокрушающий удар: damage and stun in 3.5 m, nothing beyond', () => {
        const { g, sp, enemy, lost } = setup('warrior', { Q: 1 });
        const near = enemy(2, 0), far = enemy(7, 0);
        const mana = g.mana;
        expect(g.cast('Q')).toBe(true);
        expect(lost(near)).toBeCloseTo(60 * sp * armor0, 2);
        expect(g.w.stun[near]).toBeCloseTo(1.0, 5);
        expect(lost(far)).toBe(0);
        expect(mana - g.mana).toBe(60);
        expect(g.cds.Q).toBe(9);
        expect(g.cast('Q')).toBe(false); // on cooldown
    });
    it('W Ответный удар: attacks sometimes stun (30% at level 5)', () => {
        const { g, enemy, ticks } = setup('warrior', { W: 5 });
        g.syncHero(false);
        const e = enemy(1.2, 0, 1e7);
        let stunned = 0;
        for (let i = 0; i < 600; i++) {
            ticks(1);
            if (g.w.stun[e] > 0.55)
                stunned++;
        }
        expect(stunned).toBeGreaterThan(0);
    });
    it('E Рывок: dashes ~7 m to the enemy and hits everything on the way', () => {
        const { g, h, enemy, lost, ticks } = setup('warrior', { E: 1 });
        const a = enemy(3, 0), b = enemy(6, 0);
        g.cast('E');
        ticks(12);
        expect(g.w.x[h]).toBeGreaterThan(44);
        expect(lost(a)).toBeGreaterThan(0);
        expect(lost(b)).toBeGreaterThan(0);
    });
    it('R Землетрясение: 3 pulses around the hero, with slow', () => {
        const { g, sp, enemy, lost, ticks } = setup('warrior', { R: 1 });
        const e = enemy(4, 0);
        g.cast('R');
        ticks(45);
        expect(lost(e)).toBeCloseTo(3 * 120 * sp * armor0, 0);
        expect(g.w.slow[e]).toBeCloseTo(0.4, 5);
    });
});
describe('Warrior cleave', () => {
    it('melee attacks also hit neighbours of the target for 50%', () => {
        const { g, enemy, lost, ticks } = setup('warrior', {});
        g.syncHero(false);
        const a = enemy(1.2, 0), b = enemy(2.5, 1);
        ticks(30);
        expect(lost(a)).toBeGreaterThan(0);
        expect(lost(b)).toBeCloseTo(lost(a) * 0.5, 0);
    });
});
describe('Archer «Иллея»', () => {
    it('Q Веер стрел: arrows pierce and hit enemies lined up', () => {
        const { g, enemy, lost, ticks } = setup('archer', { Q: 1 });
        const a = enemy(3, 0), b = enemy(6, 0), side = enemy(0, 8);
        g.cast('Q');
        ticks(15);
        expect(lost(a)).toBeGreaterThan(0);
        expect(lost(b)).toBeGreaterThan(0);
        expect(lost(side)).toBe(0);
    });
    it('W Рикошет: an attack bounces to a second enemy', () => {
        const { g, enemy, lost, ticks } = setup('archer', { W: 1 });
        g.syncHero(false);
        const a = enemy(5, 0), b = enemy(7, 0);
        ticks(40);
        expect(lost(a)).toBeGreaterThan(0);
        expect(lost(b)).toBeGreaterThan(0);
    });
    it('E Отскок: jumps 6 m away and leaves a slowing trap', () => {
        const { g, h, enemy, ticks } = setup('archer', { E: 1 });
        const e = enemy(1.5, 0);
        g.cast('E');
        ticks(10);
        expect(g.w.x[h]).toBeLessThan(35);
        expect(g.w.slow[e]).toBeCloseTo(0.3, 5);
    });
    it('R Ливень стрел: a zone on the cluster deals damage over 6 s and slows', () => {
        const { g, sp, enemy, lost, ticks } = setup('archer', { R: 1 });
        const a = enemy(8, 0), b = enemy(9, 1);
        g.cast('R');
        ticks(6 * 20 + 2);
        expect(lost(a)).toBeCloseTo(70 * 6 * sp * armor0, -1);
        expect(lost(b)).toBeGreaterThan(0);
        expect(g.w.slow[a]).toBeCloseTo(0.35, 5);
    });
});
describe('Mage «Варна»', () => {
    it('Q Огненный шар: explodes on the first enemy, splashing 3 m', () => {
        const { g, sp, enemy, lost, ticks } = setup('mage', { Q: 1 });
        const a = enemy(5, 0), b = enemy(6.5, 1), far = enemy(5, 6);
        g.cast('Q', 45, 40);
        ticks(10);
        const dmg = g.ability('Q').damage[0];
        expect(lost(a)).toBeCloseTo(dmg * sp * armor0, 2);
        expect(lost(b)).toBeCloseTo(dmg * sp * armor0, 2);
        expect(lost(far)).toBe(0);
    });
    it('W Ледяная нова: damage and 50% slow in 5 m', () => {
        const { g, enemy, lost } = setup('mage', { W: 1 });
        const e = enemy(4, 0);
        g.cast('W');
        expect(lost(e)).toBeGreaterThan(0);
        expect(g.w.slow[e]).toBe(0.5);
        expect(g.w.slowT[e]).toBeCloseTo(2.5, 5);
    });
    it('E Скачок: instant 7 m blink along the facing direction', () => {
        const { g, h } = setup('mage', { E: 1 });
        g.cast('E');
        expect(g.w.x[h]).toBeCloseTo(47, 3);
    });
    it('R Метеор: nothing for 1 s, then big damage and a stun', () => {
        const { g, enemy, lost, ticks } = setup('mage', { R: 1 });
        const e = enemy(8, 0);
        g.cast('R');
        ticks(10);
        expect(lost(e)).toBe(0);
        ticks(12);
        expect(lost(e)).toBeGreaterThan(400);
        expect(g.w.stun[e]).toBeGreaterThan(0.5);
    });
});
describe('casting rules', () => {
    it('fails when not learned, without mana, and learning follows GDD-4.3', () => {
        const g = new Game(1, 'mage');
        g.events.length = 0;
        expect(g.cast('W')).toBe(false); // nothing learned (manual learning)
        expect(g.hero.points).toBe(1);
        g.push({ t: 'learn', key: 'R' });
        g.step();
        expect(g.hero.skills.R).toBe(0); // ultimate needs level 6
        g.push({ t: 'learn', key: 'W' });
        g.step();
        expect(g.hero.skills.W).toBe(1);
        g.mana = 10;
        expect(g.cast('W')).toBe(false);
        expect(g.events.some(e => e.t === 'castFailed' && e.reason === 'mana')).toBe(true);
    });
    it('bosses are stunned for 40% of the duration', () => {
        const g = new Game(1, 'warrior');
        const b = g.spawnEnemyAt('guardian', 0, 30);
        g.applyStun(b, 2);
        expect(g.w.stun[b]).toBeCloseTo(0.8, 5);
    });
});
