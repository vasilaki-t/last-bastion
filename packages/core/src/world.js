// Dense component storage (spec 04 §4): one typed array per field, no object per unit.
export const KIND = { hero: 0, enemy: 1, bastion: 2, summon: 3 };
export const TEAM = { defenders: 0, enemies: 1 };
export const FLAG = { elite: 1, boss: 2, buildingsOnly: 4 };
export const CAPACITY = 1024;
export class World {
    n = 0; // high-water mark: ids in [0, n) may be alive
    free = [];
    gen = new Uint32Array(CAPACITY);
    alive = new Uint8Array(CAPACITY);
    kind = new Uint8Array(CAPACITY);
    team = new Uint8Array(CAPACITY);
    type = new Uint8Array(CAPACITY); // index into the enemy type list
    flags = new Uint8Array(CAPACITY);
    x = new Float32Array(CAPACITY);
    y = new Float32Array(CAPACITY);
    r = new Float32Array(CAPACITY);
    hp = new Float32Array(CAPACITY);
    maxHp = new Float32Array(CAPACITY);
    armor = new Float32Array(CAPACITY);
    dmg = new Float32Array(CAPACITY);
    atkInt = new Float32Array(CAPACITY);
    atkCd = new Float32Array(CAPACITY);
    range = new Float32Array(CAPACITY);
    speed = new Float32Array(CAPACITY);
    projSpeed = new Float32Array(CAPACITY);
    stun = new Float32Array(CAPACITY);
    slow = new Float32Array(CAPACITY); // 0..1 speed reduction
    slowT = new Float32Array(CAPACITY);
    target = new Int32Array(CAPACITY).fill(-1);
    targetGen = new Uint32Array(CAPACITY);
    gate = new Int8Array(CAPACITY);
    wp = new Int16Array(CAPACITY);
    gold = new Float32Array(CAPACITY);
    xp = new Float32Array(CAPACITY);
    spawn() {
        const id = this.free.length ? this.free.pop() : this.n++;
        if (id >= CAPACITY)
            throw new Error('world capacity exceeded');
        this.gen[id]++;
        this.alive[id] = 1;
        this.flags[id] = 0;
        this.stun[id] = 0;
        this.slow[id] = 0;
        this.slowT[id] = 0;
        this.atkCd[id] = 0;
        this.projSpeed[id] = 0;
        this.target[id] = -1;
        this.wp[id] = 0;
        this.gate[id] = -1;
        this.gold[id] = 0;
        this.xp[id] = 0;
        return id;
    }
    /** Removes a unit for good; its id may be reused (targets are checked by generation). */
    remove(id) { this.alive[id] = 0; this.free.push(id); }
    setTarget(id, t) { this.target[id] = t; this.targetGen[id] = t >= 0 ? this.gen[t] : 0; }
    validTarget(id) {
        const t = this.target[id];
        return t >= 0 && this.alive[t] && this.gen[t] === this.targetGen[id] ? t : -1;
    }
    dist(a, b) { return Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b]); }
    /** Gap between two circles' edges. */
    gap(a, b) { return this.dist(a, b) - this.r[a] - this.r[b]; }
}
/** Uniform grid rebuilt every tick: neighbour queries in O(units nearby), not O(n²). */
export class Grid {
    size;
    cell;
    head;
    next = new Int32Array(CAPACITY);
    cols;
    constructor(size, cell) {
        this.size = size;
        this.cell = cell;
        this.cols = Math.ceil(size / cell);
        this.head = new Int32Array(this.cols * this.cols).fill(-1); // empty until the first rebuild
    }
    cellOf(v) { return Math.min(this.cols - 1, Math.max(0, Math.floor((v + this.size / 2) / this.cell))); }
    rebuild(w) {
        this.head.fill(-1);
        for (let i = 0; i < w.n; i++) {
            if (!w.alive[i])
                continue;
            const c = this.cellOf(w.y[i]) * this.cols + this.cellOf(w.x[i]);
            this.next[i] = this.head[c];
            this.head[c] = i;
        }
    }
    /** Calls fn for every unit whose cell overlaps the square around (x, y). */
    query(x, y, radius, fn) {
        const x0 = this.cellOf(x - radius), x1 = this.cellOf(x + radius), y0 = this.cellOf(y - radius), y1 = this.cellOf(y + radius);
        for (let cy = y0; cy <= y1; cy++)
            for (let cx = x0; cx <= x1; cx++)
                for (let i = this.head[cy * this.cols + cx]; i !== -1; i = this.next[i])
                    fn(i);
    }
}
/** xorshift32 — the core never uses Math.random (spec 04 §1). */
export function makeRng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
