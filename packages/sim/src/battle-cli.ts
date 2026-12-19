// Deterministic headless audit: npm run battle -- 3 [strategy,other].
import { content } from '@lb/content';
import { playHeadless } from './bot';

const runs = Number(process.argv[2] ?? 4);
const ids = process.argv[3]?.split(',') ?? ['none', 'xp_only', 'stats_only', 'items_only', 'bastion_only', 'balanced', 'xp_lean', 'items_lean', 'fortress', 'hoarder'];
if (!Number.isSafeInteger(runs) || runs < 1 || ids.some(id => !content.strategies.some(s => s.id === id))) throw new Error('Expected positive seed count and existing strategy IDs');
const heroes = Object.keys(content.heroes);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log(`Headless audit: ${runs} seeds × ${heroes.length} heroes × ${ids.length} strategies. Adaptive difficulty: ${process.env.ADAPT === '1' ? 'on' : 'off'}.`);
for (const id of ids) {
  const games = heroes.flatMap(hero => Array.from({length:runs}, (_, i) => ({ hero, ...playHeadless(100 + i, hero, id) })));
  const lost = games.filter(g => g.state === 'lost');
  const out = {
    strategy: id, games: games.length, wins: games.filter(g => g.state === 'won').length,
    losses: lost.length, unfinished: games.filter(g => g.state === 'playing').length,
    medianLossWave: median(lost.map(g => g.wave)) ?? null, medianLevel: median(games.map(g => g.level)),
    byHero: Object.fromEntries(heroes.map(h => [h, games.filter(g => g.hero === h).map(g => [g.state, g.wave, g.level])])),
  };
  console.log(JSON.stringify(out));
}
