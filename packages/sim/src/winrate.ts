// Win rate on a difficulty for a set of heroes: `tsx packages/sim/src/winrate.ts <heroes,comma> [seeds] [hpMult] [dmgMult]`.
// Overrides of the Normal multipliers let the tuner try values without editing content.
import { content } from '@lb/content';
import { playHeadless } from './bot';
const heroes = process.argv[2].split(','), seeds = Number(process.argv[3] ?? 2);
const hp = process.argv[4] ? Number(process.argv[4]) : undefined, dmg = process.argv[5] ? Number(process.argv[5]) : undefined;
const c = hp || dmg ? { ...content, difficulty: { ...content.difficulty, normal: { ...content.difficulty.normal, ...(hp ? { enemyHp: hp } : {}), ...(dmg ? { enemyDmg: dmg } : {}) } } } : content;
for (const h of heroes) {
  const r = ['balanced', 'items_lean', 'fortress'].flatMap(st => Array.from({ length: seeds }, (_, i) => playHeadless(200 + i, h, st, 200_000, c)));
  console.log(JSON.stringify({ hero: h, wins: r.filter(x => x.state === 'won').length, games: r.length, waves: r.map(x => x.wave), adapt: r.map(x => x.adapt) }));
}
