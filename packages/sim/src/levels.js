// Hero level reached by bots: `tsx levels.ts [killBaseMult]`.
import { content } from '@lb/content';
import { playHeadless } from './bot';
const m = Number(process.argv[2] ?? 1);
const c = { ...content, economy: { ...content.economy, xp: { ...content.economy.xp, killBase: content.economy.xp.killBase * m } } };
for (const h of ['warrior', 'mage', 'archer', 'necromancer']) {
    const r = [0, 1].map(i => playHeadless(300 + i, h, 'balanced', 200_000, c));
    console.log(h, r.map(x => `${x.state} w${x.wave} L${x.level}`).join(' | '));
}
