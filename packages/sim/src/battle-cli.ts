// Combat simulator: `pnpm battle [runs]` — bots play full games with every hero and strategy,
// then the balance checks E1, E2, E3, E5 (spec 03 §6) are evaluated on real combat.
import { content } from '@lb/content';
import { playHeadless } from './bot';

const runs = Number(process.argv[2] ?? 4);
const ids = ['none', 'xp_only', 'stats_only', 'items_only', 'bastion_only', 'balanced', 'xp_lean', 'items_lean', 'fortress', 'hoarder'];
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const res: Record<string, { hero: string; won: boolean; wave: number; level: number }[]> = {};
const t0 = Date.now();
for (const id of ids) {
  res[id] = [];
  for (const hero of Object.keys(content.heroes))
    for (let i = 0; i < runs; i++) { const r = playHeadless(100 + i, hero, id); res[id].push({ hero, won: r.state === 'won', wave: r.wave, level: r.level }); }
}
const row = (id: string) => { const r = res[id]; return { win: r.filter(x => x.won).length / r.length, lost: median(r.map(x => x.won ? 31 : x.wave)), level: median(r.map(x => x.level)) }; };
console.log(`\nБоевой симулятор: ${runs} партий × 3 героя на стратегию (${((Date.now() - t0) / 1000).toFixed(0)} с)`);
console.table(Object.fromEntries(ids.map(id => { const r = row(id); return [id, { 'победы %': Math.round(r.win * 100), 'волна поражения': r.lost > 30 ? '—' : r.lost, 'уровень': r.level }]; })));
const mixed = ['balanced', 'xp_lean', 'items_lean', 'fortress'], pure = ['xp_only', 'stats_only', 'items_only', 'bastion_only'];
const mixedWin = mixed.reduce((a, id) => a + row(id).win, 0) / mixed.length;
const heroWin = Object.keys(content.heroes).map(h => { const r = mixed.flatMap(id => res[id].filter(x => x.hero === h)); return [h, r.filter(x => x.won).length / r.length] as const; });
const checks = [
  ['E1', 'ничего не покупать: падение на 12–16', row('none').lost, row('none').lost >= 12 && row('none').lost <= 16],
  ['E2', 'чистые: падение на 18–27', pure.map(id => `${id} ${row(id).lost > 30 ? 'победа' : row(id).lost}`).join(', '), pure.every(id => row(id).lost >= 18 && row(id).lost <= 27)],
  ['E3', 'смешанные: победа 60–90%', Math.round(mixedWin * 100) + '%', mixedWin >= 0.6 && mixedWin <= 0.9],
  ['E5', 'разброс героев ≤ 10 п.п.', heroWin.map(([h, v]) => `${h} ${Math.round(v * 100)}%`).join(', '), Math.max(...heroWin.map(x => x[1])) - Math.min(...heroWin.map(x => x[1])) <= 0.1],
] as const;
for (const [id, name, val, ok] of checks) console.log(`${ok ? 'OK  ' : 'FAIL'} ${id} ${name}; сейчас: ${val}`);
