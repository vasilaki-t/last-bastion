import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import * as E from '@lb/economy';
import { Game, KIND } from '../src/index';
const enemies = (g) => { const out = []; for (let i = 0; i < g.w.n; i++)
    if (g.w.alive[i] && g.w.kind[i] === KIND.enemy)
        out.push(i); return out; };
describe('ARCH-1 determinism', () => {
    it('same seed + same commands → same state hash', () => {
        const play = () => { const g = new Game(7, 'archer'); for (let i = 0; i < 2400; i++) {
            if (i === 100)
                g.push({ t: 'move', dx: 0, dy: -1 });
            if (i === 300)
                g.push({ t: 'move', dx: 0, dy: 0 });
            g.step();
        } return g.stateHash(); };
        expect(play()).toBe(play());
    });
    it('different seeds diverge', () => {
        const run = (s) => { const g = new Game(s, 'mage'); g.run(1500); return g.stateHash(); };
        expect(run(1)).not.toBe(run(2));
    });
});
describe('GDD-6 waves', () => {
    it('first wave starts after the configured delay and spawns n(1) enemies from 2 gates', () => {
        const g = new Game(1, 'warrior');
        const ev = g.run(content.combat.firstWaveDelay * content.combat.tickRate + 1);
        const ws = ev.find(e => e.t === 'waveStarted');
        expect(ws && ws.t === 'waveStarted' && ws.gates.length).toBe(2);
        g.run(20 * 20);
        expect(g.kills + enemies(g).length).toBe(E.enemyCount(1));
    });
    it('calling a wave early pays 2 gold per remaining second', () => {
        const g = new Game(1, 'warrior');
        g.run(100); // 5 s passed, 15 s left
        const before = g.gold;
        g.push({ t: 'callWave' });
        g.step();
        expect(g.gold - before).toBe(E.earlyCallBonus(15 - g.dt));
        expect(g.wave).toBe(1);
    });
    it('the next wave comes on the timer even if the previous one is alive', () => {
        const g = new Game(1, 'warrior');
        g.push({ t: 'callWave' });
        g.step();
        g.run(content.economy.waveInterval * content.combat.tickRate + 1); // +1: float accumulation of dt
        expect(g.wave).toBe(2);
    });
});
describe('GDD-5 combat', () => {
    it('armor reduces damage by 0.06A/(1+0.06A)', () => {
        const g = new Game(1, 'warrior'), b = g.bastionId, hp0 = g.w.hp[b];
        g.damage(b, 100, -1);
        expect(hp0 - g.w.hp[b]).toBeCloseTo(100 * (1 - E.armorReduction(content.bastion.armor)), 3);
    });
    it('a standing hero auto-attacks and kills enemies that come near, earning gold and XP', () => {
        const g = new Game(3, 'warrior');
        g.push({ t: 'callWave' });
        const ev = g.run(60 * 20);
        expect(ev.some(e => e.t === 'attack' && e.source === g.heroId)).toBe(true);
        expect(g.kills).toBeGreaterThan(0);
        expect(g.gold).toBeGreaterThan(content.waves.startGold);
        expect(g.hero.level + g.hero.xp).toBeGreaterThan(1);
    });
    it('the hero dies and respawns after 4 + 1.2·level seconds', () => {
        const g = new Game(1, 'mage');
        g.damage(g.heroId, 1e6, -1);
        const ev = g.run(1);
        expect(g.w.alive[g.heroId]).toBe(0);
        g.run(Math.ceil((4 + 1.2 * g.hero.level) * 20) + 1);
        expect(g.w.alive[g.heroId]).toBe(1);
        expect(ev).toBeDefined();
    });
    it('the game is lost when the Bastion falls', () => {
        const g = new Game(1, 'mage');
        g.damage(g.bastionId, 1e9, -1);
        expect(g.state).toBe('lost');
    });
});
