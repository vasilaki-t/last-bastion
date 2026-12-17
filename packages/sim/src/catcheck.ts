// Catapult impact check: `tsx packages/sim/src/catcheck.ts <hero> [seeds]` with CATAPULT=off|nochase|on.
import { content } from '@lb/content';
import { playHeadless } from './bot';
const hero = process.argv[2] ?? 'warrior', seeds = Number(process.argv[3] ?? 2), mode = process.env.CATAPULT ?? 'on';
const c = mode === 'off' ? { ...content, enemies: { ...content.enemies, catapult: { ...content.enemies.catapult!, weight: 0 } } } : content;
const r = ['balanced', 'items_lean', 'fortress'].flatMap(st => Array.from({ length: seeds }, (_, i) => playHeadless(200 + i, hero, st, 200_000, c)));
console.log(JSON.stringify({ hero, mode, wins: r.filter(x => x.state === 'won').length, games: r.length, waves: r.map(x => x.wave) }));
