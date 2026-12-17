// Random search on the combat simulator (real games, bots): `pnpm tsx packages/sim/src/tune-battle.ts [samples] [seeds] [rngSeed] [startJSON]`.
import { content } from '@lb/content';
import { makeRng } from '@lb/core';
import { playHeadless } from './bot';
export const PARAMS = [
    { path: 'bastion.dps', lo: 60, hi: 260, int: true },
    { path: 'bastion.hp', lo: 5000, hi: 12000, int: true },
    { path: 'waves.enemyBase.hp', lo: 90, hi: 150, int: true },
    { path: 'economy.enemies.hpGrowth', lo: 1.03, hi: 1.06 },
    { path: 'economy.gold.killBase', lo: 6, hi: 14 },
    { path: 'economy.gold.waveBonusBase', lo: 25, hi: 120, int: true },
];
export function apply(base, v) {
    const c = JSON.parse(JSON.stringify(base));
    for (const p of PARAMS) {
        const k = p.path.split('.');
        let o = c;
        for (const x of k.slice(0, -1))
            o = o[x];
        o[k.at(-1)] = p.int ? Math.round(v[p.path]) : +v[p.path].toFixed(3);
    }
    return c;
}
const MIXED = ['balanced', 'xp_lean', 'items_lean', 'fortress'], PURE = ['xp_only', 'stats_only', 'items_only', 'bastion_only'];
export function evaluate(c, seeds) {
    const res = {};
    for (const id of ['none', ...PURE, ...MIXED]) {
        res[id] = [];
        for (const hero of Object.keys(c.heroes))
            for (let i = 0; i < seeds; i++) {
                const r = playHeadless(100 + i, hero, id, 200_000, c);
                res[id].push({ hero, won: r.state === 'won', wave: r.wave, level: r.level });
            }
    }
    const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const lost = (id) => med(res[id].map(x => (x.won ? c.economy.waveCount + 1 : x.wave)));
    const win = (rs) => rs.filter(x => x.won).length / rs.length;
    const out = (x, lo, hi) => (x < lo ? lo - x : x > hi ? x - hi : 0);
    const mixedWin = win(MIXED.flatMap(id => res[id]));
    const heroWin = Object.keys(c.heroes).map(h => win(MIXED.flatMap(id => res[id].filter(x => x.hero === h))));
    // Targets of spec 03 §6 were set for 30 waves; spec 09 scales them with the campaign length.
    const k = c.economy.waveCount / 30, W1 = c.economy.waveCount + 1;
    const d = out(lost('none'), 12 * k, 16 * k) / 4 + PURE.reduce((a, id) => a + out(lost(id), 18 * k, 27 * k) / 4 + Math.max(0, win(res[id]) - 0.45), 0)
        + out(mixedWin, 0.6, 0.9) * 5 + MIXED.reduce((a, id) => a + Math.max(0, W1 - lost(id)), 0) / MIXED.length / 10
        + Math.max(0, Math.max(...heroWin) - Math.min(...heroWin) - 0.1) * 2;
    return { d, summary: { lvlBalanced: med(res.balanced.map(x => x.level)), lvlXpOnly: med(res.xp_only.map(x => x.level)), none: lost('none'), pure: PURE.map(lost), mixedWin: Math.round(mixedWin * 100), heroWin: heroWin.map(x => Math.round(x * 100)) } };
}
if (process.argv[1]?.endsWith('tune-battle.ts')) {
    const N = Number(process.argv[2] ?? 30), seeds = Number(process.argv[3] ?? 2), rng = makeRng(Number(process.argv[4] ?? 5));
    let best = process.argv[5] ? { d: Infinity, v: JSON.parse(process.argv[5]) } : null;
    for (let i = 0; i < N; i++) {
        const v = Object.fromEntries(PARAMS.map(p => [p.path, best && (i === 0 || rng() < 0.6)
                ? Math.min(p.hi, Math.max(p.lo, best.v[p.path] + (i === 0 ? 0 : (rng() - 0.5) * (p.hi - p.lo) * 0.3)))
                : p.lo + rng() * (p.hi - p.lo)]));
        const { d, summary } = evaluate(apply(content, v), seeds);
        if (!best || d < best.d) {
            best = { d, v };
            console.log(i, d.toFixed(2), JSON.stringify(summary), JSON.stringify(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, +x.toFixed(3)]))));
        }
    }
    console.log('done');
}
