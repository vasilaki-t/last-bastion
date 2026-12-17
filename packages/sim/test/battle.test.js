import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game } from '@lb/core';
import { botCommands, playHeadless } from '../src/bot';
describe('stage 1 acceptance: headless game', () => {
    it('a bot plays a whole 30-wave game to the end with each hero', () => {
        for (const hero of ['warrior', 'archer', 'mage']) {
            const r = playHeadless(11, hero);
            expect(r.state === 'won' || r.state === 'lost').toBe(true);
            expect(r.wave).toBeGreaterThanOrEqual(5);
        }
    }, 60_000);
    it('a core tick with ~120 enemies stays fast', () => {
        const c = JSON.parse(JSON.stringify(content));
        c.bastion.hp = 1e12; // keep the game running while measuring
        const g = new Game(5, 'archer', c);
        for (let w = 0; w < 14; w++) {
            g.push({ t: 'callWave' });
            g.run(40);
        } // stack many waves at once
        g.run(400);
        const t0 = performance.now();
        let k = 0;
        for (; k < 200 && g.state === 'playing'; k++) {
            for (const c of botCommands(g))
                g.push(c);
            g.step();
            g.events.length = 0;
        }
        const ms = (performance.now() - t0) / k;
        console.log(`tick: ${ms.toFixed(3)} ms with ${g.enemyCountAlive()} enemies`);
        expect(ms).toBeLessThan(4);
    });
});
