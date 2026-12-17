import { makeRng } from './world';
export function roadDist(m, x, y) {
    let best = 1e9;
    for (const g of m.gates)
        for (let i = 0; i < g.road.length - 1; i++) {
            const [ax, ay] = g.road[i], [bx, by] = g.road[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
            best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
        }
    return best;
}
/** Shop houses stand a little behind their trading spot, facing the plaza. */
export const housePos = (s) => ({ x: s.x * 1.25, y: s.y * 1.25 });
export const lanterns = (m) => [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return { x: Math.cos(a) * (m.plazaRadius - 0.8), y: Math.sin(a) * (m.plazaRadius - 0.8) }; });
const cache = new WeakMap();
/** Conifers and round trees around the battlefield, clear of the plaza, roads and shops. */
export function trees(m) {
    let t = cache.get(m);
    if (t)
        return t;
    t = [];
    const r = makeRng(7), half = m.size / 2;
    let nc = 0, nr = 0;
    for (let i = 0; i < 6000 && (nc < 420 || nr < 140); i++) {
        const x = (r() - 0.5) * (m.size + 70), y = (r() - 0.5) * (m.size + 70), roll = r(), s = 0.7 + r() * 0.7;
        if (Math.hypot(x, y) < m.plazaRadius + 4 || roadDist(m, x, y) < 6 || Math.hypot(x - m.fountain.x, y - m.fountain.y) < m.fountain.radius + 4 || m.shops.some(sh => { const p = housePos(sh); return Math.hypot(x - p.x, y - p.y) < 6.5; }))
            continue;
        const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - half + 6);
        if (roll < 0.75 && nc < 420) {
            t.push({ x, y, s, round: false });
            nc++;
        }
        else if (roll >= 0.75 && nr < 140 && edge < 14) {
            t.push({ x, y, s, round: true });
            nr++;
        }
    }
    cache.set(m, t);
    return t;
}
export function obstacles(m) {
    const o = [{ x: m.bastion.x, y: m.bastion.y, r: m.bastion.radius + 1.2, heroOnly: true }, { x: m.fountain.x, y: m.fountain.y, r: m.fountain.radius }];
    for (const s of m.shops) {
        const p = housePos(s);
        o.push({ x: p.x, y: p.y, r: 2.5 });
    }
    for (const l of lanterns(m))
        o.push({ x: l.x, y: l.y, r: 0.35 });
    for (const t of trees(m))
        o.push({ x: t.x, y: t.y, r: (t.round ? 1.0 : 0.85) * t.s });
    return o;
}
