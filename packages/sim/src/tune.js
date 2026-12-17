// Random search over balance parameters to make checks E1–E8 pass (spec/03-economy.md §6–7).
// Usage: pnpm tsx packages/sim/src/tune.ts [samples] [runsPerCombo] [seed]
import { content } from '@lb/content';
import { buildReport } from './report';
import { makeRng } from './model';
export const PARAMS = [
    { path: 'economy.enemies.hpGrowth', lo: 1.04, hi: 1.10 },
    { path: 'economy.enemies.dmgGrowth', lo: 1.03, hi: 1.08 },
    { path: 'economy.gold.killGrowth', lo: 1.06, hi: 1.10 },
    { path: 'economy.xp.killGrowth', lo: 1.08, hi: 1.12 },
    { path: 'economy.xp.levelExp', lo: 1.3, hi: 1.9 },
    { path: 'heroGrowthMult', lo: 1.0, hi: 1.8, heroGrowth: true },
    { path: 'bossHpScale', lo: 0.15, hi: 1.0, bossHp: true },
    { path: 'economy.shops.stat.growth', lo: 1.05, hi: 1.12 },
];
export function apply(base, v) {
    const c = JSON.parse(JSON.stringify(base));
    for (const p of PARAMS) {
        const x = v[p.path];
        if (p.bossHp) {
            for (const b of Object.values(c.waves.bosses))
                b.hp = Math.round(b.hp * x / 100) * 100;
            continue;
        }
        if (p.heroGrowth) {
            for (const h of Object.values(c.heroes))
                for (const k of ['str', 'agi', 'int'])
                    h.growth[k] = +(h.growth[k] * x).toFixed(2);
            continue;
        }
        const keys = p.path.split('.');
        let o = c;
        for (const k of keys.slice(0, -1))
            o = o[k];
        o[keys.at(-1)] = +x.toFixed(3);
    }
    return c;
}
// Distance of a report from all targets; 0 means every check passes.
export function score(c, runs) {
    const r = buildReport(runs, c), s = r.byStrategy;
    const out = (x, lo, hi) => x < lo ? lo - x : x > hi ? x - hi : 0;
    const pure = ['xp_only', 'stats_only', 'items_only', 'bastion_only'];
    const mixed = ['balanced', 'xp_lean', 'items_lean', 'fortress'];
    const mixedWin = mixed.reduce((a, k) => a + s[k].win, 0) / mixed.length;
    let d = out(s.none.lostAtMedian, 12, 16) / 4
        + pure.reduce((a, k) => a + out(s[k].lostAtMedian, 18, 27) / 4 + Math.max(0, s[k].win - 0.45), 0)
        + out(mixedWin, 0.6, 0.9) * 5
        + mixed.reduce((a, k) => a + Math.max(0, 31 - s[k].lostAtMedian), 0) / mixed.length / 10;
    for (const ch of r.checks)
        if (!ch.pass && ['E4', 'E5', 'E6', 'E7', 'E8'].includes(ch.id))
            d += 0.5;
    return { d, r };
}
if (process.argv[1]?.endsWith('tune.ts')) {
    const N = Number(process.argv[2] ?? 60), runs = Number(process.argv[3] ?? 8), rng = makeRng(Number(process.argv[4] ?? 7));
    let best = process.argv[5] ? { d: Infinity, v: JSON.parse(process.argv[5]) } : null;
    for (let i = 0; i < N; i++) {
        const v = Object.fromEntries(PARAMS.map(p => [p.path, best && (i === 0 ? true : rng() < 0.6)
                ? Math.min(p.hi, Math.max(p.lo, (best.v[p.path] ?? (p.lo + p.hi) / 2) + (i === 0 ? 0 : (rng() - 0.5) * (p.hi - p.lo) * 0.25)))
                : p.lo + rng() * (p.hi - p.lo)]));
        const { d } = score(apply(content, v), runs);
        if (!best || d < best.d) {
            best = { d, v };
            console.log(i, d.toFixed(3), JSON.stringify(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, +x.toFixed(3)]))));
        }
    }
}
