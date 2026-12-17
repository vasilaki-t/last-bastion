// Who hurts the Bastion: damage by enemy type per wave from `fromWave` on.
import { content } from '@lb/content';
import { Game, KIND } from '@lb/core';
import { botCommands, newBot } from './bot';
const hero = process.argv[2], seed = Number(process.argv[3] ?? 201), from = Number(process.argv[4] ?? 45);
const g = new Game(seed, hero, content, { autoLearn: true });
const bot = newBot(content.strategies.find(s => s.id === 'balanced'), seed);
const types = Object.keys(content.enemies);
let by = {}, wave = 0, heroFar = 0, n = 0;
while (g.state === 'playing' && g.tick < 200_000) {
    for (const c of botCommands(g, bot))
        g.push(c);
    g.step();
    if (g.wave >= from) {
        for (const e of g.events)
            if (e.t === 'damage' && e.target === g.bastionId && e.source >= 0) {
                const t = g.w.kind[e.source] === KIND.enemy ? types[g.w.type[e.source]] : 'other';
                by[t] = (by[t] ?? 0) + e.amount;
            }
        n++;
        if (Math.hypot(g.w.x[g.heroId], g.w.y[g.heroId]) > 15)
            heroFar++;
    }
    g.events.length = 0;
    if (g.wave !== wave) {
        if (wave >= from)
            console.log('w' + wave, JSON.stringify(Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v)]))), 'heroFar%', Math.round(heroFar / Math.max(1, n) * 100), 'alive', g.enemyCountAlive());
        by = {};
        heroFar = 0;
        n = 0;
        wave = g.wave;
    }
}
console.log(g.state, g.wave, JSON.stringify(by), 'alive', g.enemyCountAlive());
