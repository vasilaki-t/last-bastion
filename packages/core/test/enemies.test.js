// Enemy and boss abilities (spec 02 §2–3).
import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import * as E from '@lb/economy';
import { Game, KIND } from '../src/index';
function arena() {
    const g = new Game(3, 'warrior');
    const h = g.heroId;
    g.w.x[h] = 40;
    g.w.y[h] = 40;
    g.w.dmg[h] = 0;
    const put = (type, dx, dy) => { const id = g.spawnEnemyAt(type, 40 + dx, 40 + dy); g.w.speed[id] = 0; g.w.dmg[id] = type === 'guardian' || type === 'rift_lord' ? g.w.dmg[id] : 0; g.refreshGrid(); return id; };
    const ticks = (n) => { for (let i = 0; i < n; i++)
        g.step(); };
    const count = (type) => { let k = 0; for (let i = 0; i < g.w.n; i++)
        if (g.w.alive[i] && g.w.kind[i] === KIND.enemy && g.enemyTypes[g.w.type[i]] === type)
            k++; return k; };
    return { g, h, put, ticks, count };
}
describe('enemies', () => {
    it('Знахарь heals allies within 6 m by 8% of max HP', () => {
        const { g, put, ticks } = arena();
        put('healer', 10, 0);
        const hurt = put('raider', 12, 0);
        g.w.hp[hurt] = 1;
        ticks(100);
        expect(g.w.hp[hurt]).toBeGreaterThan(1 + g.w.maxHp[hurt] * 0.07);
    });
    it('Колдун throws a fireball at the hero', () => {
        const { g, h, put, ticks } = arena();
        put('warlock', 5, 0);
        const hp = g.w.hp[h];
        ticks(130);
        expect(g.w.hp[h]).toBeLessThan(hp);
    });
    it('Подрывник blows up at the Bastion without giving gold', () => {
        const g = new Game(1, 'warrior');
        g.w.x[g.heroId] = 40;
        const b = g.spawnEnemyAt('bomber', 0, 6), hp = g.w.hp[g.bastionId], gold = g.gold;
        g.w.hp[b] = g.w.maxHp[b] = 1e6; // so the Bastion cannot shoot it first
        g.refreshGrid();
        g.step();
        expect(g.w.alive[b]).toBe(0);
        expect(hp - g.w.hp[g.bastionId]).toBeGreaterThan(100);
        expect(g.gold).toBe(gold);
    });
    it('a Подрывник killed next to the hero hurts him for 30% of the blast', () => {
        const { g, h, put } = arena();
        const b = put('bomber', 1, 0), armor = g.w.armor[h];
        g.events.length = 0;
        g.damage(b, 1e6, h); // the kill also levels the hero up, so read the damage event, not HP
        const hit = g.events.find(e => e.t === 'damage' && e.target === h);
        const blast = 200 * E.dmgMult(1) * (1 - E.armorReduction(armor));
        expect(hit && hit.t === 'damage' && hit.amount).toBeCloseTo(blast * 0.3, 1);
    });
    it('Гончая ignores slows below 30%', () => {
        const { g, put, ticks } = arena();
        const d = put('hound', 0, 20);
        g.w.speed[d] = content.enemies.hound.speed;
        g.w.wp[d] = 99;
        g.w.slow[d] = 0.25;
        g.w.slowT[d] = 10;
        const x0 = g.w.x[d], y0 = g.w.y[d];
        ticks(20);
        expect(Math.hypot(g.w.x[d] - x0, g.w.y[d] - y0)).toBeCloseTo(content.enemies.hound.speed, 1); // full speed for 1 s
    });
    it('Латник: abilities pierce 50% of his armor', () => {
        const { g, h, put } = arena();
        const p = put('plate', 3, 0), hp = g.w.hp[p];
        g.damage(p, 100, h, false, true);
        expect(hp - g.w.hp[p]).toBeCloseTo(100 * (1 - E.armorReduction(g.w.armor[p] * 0.5)), 2);
    });
    it('elite enemies carry one aura', () => {
        const g = new Game(5, 'warrior');
        for (let i = 0; i < 5; i++) {
            g.push({ t: 'callWave' });
            g.step();
        }
        g.run(200);
        const ext = g.ext;
        let elites = 0;
        for (let i = 0; i < g.w.n; i++)
            if (g.w.alive[i] && g.w.flags[i] & 1) {
                elites++;
                expect(ext[i].aura).toBeGreaterThanOrEqual(0);
            }
        expect(elites).toBeGreaterThan(0);
    });
});
describe('bosses', () => {
    it('Каменный страж stomps: the hero is stunned for 1.5 s', () => {
        const { g, h, put, ticks } = arena();
        put('guardian', 3, 0);
        let stunned = false;
        for (let i = 0; i < 200 && !stunned; i++) {
            ticks(1);
            if (g.w.stun[h] > 1.3)
                stunned = true;
        }
        expect(stunned).toBe(true);
    });
    it('Королева роя summons 6 hounds and spits poison that slows the hero', () => {
        const { g, h, put, ticks, count } = arena();
        put('swarm_queen', 4, 0);
        ticks(220);
        expect(count('hound')).toBeGreaterThanOrEqual(6);
        let slowed = false;
        for (let i = 0; i < 160 && !slowed; i++) {
            ticks(1);
            if (g.w.slowT[h] > 0 && g.w.slow[h] >= 0.4)
                slowed = true;
        }
        expect(slowed).toBe(true);
    });
    it('Владыка разлома calls an elite escort at 50% and enrages at 25%', () => {
        const { g, put, ticks, count } = arena();
        const b = put('rift_lord', 0, 30);
        const int0 = g.w.atkInt[b];
        g.w.hp[b] = g.w.maxHp[b] * 0.45;
        ticks(1);
        expect(count('raider')).toBe(6);
        g.w.hp[b] = g.w.maxHp[b] * 0.2;
        ticks(1);
        expect(g.w.atkInt[b]).toBeCloseTo(int0 / 1.5, 4);
    });
});
