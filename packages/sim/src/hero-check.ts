// Quick per-hero balance check on the combat simulator: `pnpm tsx packages/sim/src/hero-check.ts <hero> [seeds]`.
import { playHeadless } from './bot';
const hero = process.argv[2], seeds = Number(process.argv[3] ?? 2);
const r = ['balanced', 'items_lean', 'fortress'].flatMap(st => Array.from({ length: seeds }, (_, i) => playHeadless(100 + i, hero, st)));
const n = playHeadless(100, hero, 'none');
console.log(hero.padEnd(12), 'mixed', r.filter(x => x.state === 'won').length + '/' + r.length, 'waves', r.map(x => x.wave).join(','), '| none', n.wave, '| items', r[0].items.join(','));
