// Runs every hero × strategy and checks balance targets E1–E8 (spec/03-economy.md §6).
import { content as defaultContent, type Content } from '@lb/content';
import { runGame, type RunResult } from './model';

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)]! : 0; };
const pct = (a: RunResult[]) => a.length ? a.filter(r => r.won).length / a.length : 0;

export interface Check { id: string; name: string; target: string; value: string; pass: boolean }
export interface Report { runs: RunResult[]; byStrategy: Record<string, { win: number; lostAtMedian: number; finalP: number; level: number }>; checks: Check[] }

export function buildReport(runsPer = 100, c: Content = defaultContent): Report {
  const runs: RunResult[] = [];
  for (const hero of Object.keys(c.heroes))
    for (const st of c.strategies)
      for (let i = 0; i < runsPer; i++) runs.push(runGame(hero, st, 1000 + i * 7919, c));
  const of = (pred: (r: RunResult) => boolean) => runs.filter(pred);
  const group = (g: string) => new Set(c.strategies.filter(s => s.group === g).map(s => s.id));
  const pure = group('pure'), mixed = group('mixed');
  const byStrategy: Report['byStrategy'] = {};
  for (const st of c.strategies) {
    const rs = of(r => r.strategy === st.id);
    byStrategy[st.id] = { win: pct(rs), lostAtMedian: median(rs.map(r => r.lostAt ?? 31)), finalP: median(rs.map(r => r.finalP)), level: median(rs.map(r => r.level)) };
  }
  const checks: Check[] = [];
  const add = (id: string, name: string, target: string, value: string, pass: boolean) => checks.push({ id, name, target, value, pass });

  const none = byStrategy['none']!;
  add('E1', 'Ничего не покупать', 'падение на волнах 12–16', `медиана: ${none.lostAtMedian > 30 ? 'победа' : 'волна ' + none.lostAtMedian}`, none.lostAtMedian >= 12 && none.lostAtMedian <= 16);

  const pureVals = [...pure].map(id => [id, byStrategy[id]!] as const);
  add('E2', 'Чистые стратегии', 'падение на 18–27, победа < 50%',
    pureVals.map(([id, v]) => `${id}: ${v.lostAtMedian > 30 ? 'победа' : v.lostAtMedian} (${Math.round(v.win * 100)}%)`).join('; '),
    pureVals.every(([, v]) => v.lostAtMedian >= 18 && v.lostAtMedian <= 27 && v.win < 0.5));

  const mixedWin = pct(of(r => mixed.has(r.strategy) && r.strategy !== 'hoarder'));
  add('E3', 'Смешанные стратегии', 'победа 60–90%', `${Math.round(mixedWin * 100)}%`, mixedWin >= 0.6 && mixedWin <= 0.9);

  const best = byStrategy['greedy']!.finalP, mixedMed = median(of(r => mixed.has(r.strategy)).map(r => r.finalP));
  const gap = best / mixedMed - 1;
  add('E4', 'Лучшая против медианной смешанной', '≤ 25% силы', `${Math.round(gap * 100)}%`, gap <= 0.25);

  const heroWin = Object.keys(c.heroes).map(hid => [hid, pct(of(r => r.hero === hid && mixed.has(r.strategy)))] as const);
  const spread = Math.max(...heroWin.map(x => x[1])) - Math.min(...heroWin.map(x => x[1]));
  add('E5', 'Равенство героев', 'разброс побед ≤ 10 п.п.', heroWin.map(([h, v]) => `${h} ${Math.round(v * 100)}%`).join(', '), spread <= 0.10);

  const bal = of(r => r.strategy === 'balanced');
  // v1.1: boss waves are excluded — a boss fight is meant to take longer.
  const nb = (r: RunResult) => r.clearTimes.filter((_, i) => (i + 1) % c.economy.enemies.bossEvery !== 0);
  const ct = bal.flatMap(nb);
  const ctLo = median(bal.map(r => Math.min(...nb(r)))), ctHi = median(bal.map(r => Math.max(...nb(r))));
  add('E6', 'Время зачистки без волн босса (balanced)', '15–35 с', `${ctLo.toFixed(0)}–${ctHi.toFixed(0)} с (медиана ${median(ct).toFixed(0)})`, ctLo >= 15 && ctHi <= 35);

  const gapSec = median(of(r => mixed.has(r.strategy)).map(r => r.maxGapSec));
  add('E7', 'Пауза между улучшениями', '≤ 150 с', `${gapSec} с`, gapSec <= 150);

  const hoard = byStrategy['hoarder']!.win, balW = byStrategy['balanced']!.win;
  add('E8', 'Копить против тратить сразу', 'разница ≤ 15 п.п.', `${Math.round(hoard * 100)}% против ${Math.round(balW * 100)}%`, Math.abs(hoard - balW) <= 0.15);
  return { runs, byStrategy, checks };
}
