// Per-hero power search on the combat simulator: scales a hero's base damage and ability damage
// until mixed strategies win ≈ target. `pnpm tsx packages/sim/src/tune-heroes.ts [hpGrowth] [seeds]`
import { content } from '@lb/content';
import { playHeadless } from './bot';
export function scaleHero(c, hero, f) {
    const h = c.heroes[hero];
    h.baseDamage = Math.round(h.baseDamage * f * 10) / 10;
    for (const a of h.abilities)
        if (a.damage)
            a.damage = a.damage.map(x => (x < 10 ? Math.round(x * (1 + (f - 1) * 0.5) * 100) / 100 : Math.round(x * f)));
}
export function heroWin(c, hero, seeds) {
    const r = ['balanced', 'items_lean', 'fortress'].flatMap(st => Array.from({ length: seeds }, (_, i) => playHeadless(100 + i, hero, st, 200_000, c)));
    return r.filter(x => x.state === 'won').length / r.length;
}
if (process.argv[1]?.endsWith('tune-heroes.ts')) {
    const hg = Number(process.argv[2] ?? 1.058), seeds = Number(process.argv[3] ?? 2), target = 0.75;
    const out = {};
    for (const hero of Object.keys(content.heroes)) {
        let best = { f: 1, w: 0, d: Infinity };
        for (const f of [0.6, 0.75, 0.9, 1, 1.15, 1.35, 1.6, 2]) {
            const c = JSON.parse(JSON.stringify(content));
            c.economy.enemies.hpGrowth = hg;
            scaleHero(c, hero, f);
            const w = heroWin(c, hero, seeds), d = Math.abs(w - target) + Math.abs(f - 1) * 0.05;
            if (d < best.d)
                best = { f, w, d };
        }
        out[hero] = best.f;
        console.log(hero, JSON.stringify(best));
    }
    console.log(JSON.stringify(out));
}
