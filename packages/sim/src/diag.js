// Per-wave trace of one bot game: `tsx diag.ts <hero> [seed] [strategy]`.
import { content } from '@lb/content';
import { Game } from '@lb/core';
import { botCommands, newBot } from './bot';
const hero = process.argv[2], seed = Number(process.argv[3] ?? 201), st = process.argv[4] ?? 'balanced';
const g = new Game(seed, hero, content, { autoLearn: true });
const bot = newBot(content.strategies.find(s => s.id === st), seed);
let wave = 0, deaths = 0, casts = 0, dmgHero = 0, dmgBast = 0;
while (g.state === 'playing' && g.tick < 200_000) {
    for (const c of botCommands(g, bot))
        g.push(c);
    g.step();
    for (const e of g.events) {
        if (e.t === 'heroDied')
            deaths++;
        if (e.t === 'cast')
            casts++;
        if (e.t === 'damage') {
            if (e.source === g.heroId)
                dmgHero += e.amount;
            else if (e.source === g.bastionId)
                dmgBast += e.amount;
        }
    }
    g.events.length = 0;
    if (g.wave !== wave) {
        console.log(`w${wave} L${g.hero.level} deaths ${deaths} casts ${casts} heroDmg ${Math.round(dmgHero)} bastDmg ${Math.round(dmgBast)} bastHp ${Math.round(g.w.hp[g.bastionId])}/${Math.round(g.w.maxHp[g.bastionId])} gold ${Math.round(g.gold)} items ${g.hero.items.join(',')} sk ${JSON.stringify(g.hero.skills)}`);
        wave = g.wave;
        deaths = casts = dmgHero = dmgBast = 0;
    }
}
console.log(g.state, g.wave);
