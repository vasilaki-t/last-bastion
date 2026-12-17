// Deterministic game simulation (spec 04 §4). Fixed tick, seeded RNG, driven only by commands.
// Stage 1 scope: map and roads, waves, enemies, Bastion, hero with auto-attack, damage/armor/crit,
// deaths, gold and XP, respawn, win/loss. Abilities, items and shops come in stage 2.
import { content as defaultContent, chapters, maps } from '@lb/content';
import * as E from '@lb/economy';
import { addXp, heroStats, learn, newHero, pickTalent, pointToStat, talentAbilityMods } from './progression';
import { obstacles } from './props';
import { CAPACITY, FLAG, Grid, KIND, TEAM, World, makeRng } from './world';
const structuredCloneLite = (v) => JSON.parse(JSON.stringify(v));
/** Hero inventory: active slots that give stats, plus a backpack whose items give none. */
export const ITEM_SLOTS = 9, PACK_SLOTS = 6;
const DASH_SPEED = 35;
/** Summoned unit kinds (index stored in world.type for rendering). */
export const SUMMON_TYPES = ['skeleton', 'clone', 'wolf', 'turret', 'golem', 'treant', 'beast'];
export class Game {
    seed;
    c;
    dt;
    w = new World();
    grid;
    rng;
    projectiles = [];
    queue = [];
    cmds = [];
    events = [];
    tick = 0;
    /** Shared game speed in co-op (changed by a command, so every page switches on the same tick). */
    speed = 1;
    state = 'playing';
    wave = 0;
    /** Campaign chapter (map) and the last wave of this game (offset + waveCount). */
    chapter;
    lastWave;
    nextWaveIn;
    gold;
    kills = 0;
    enemyTypes;
    hero;
    heroId;
    bastionId;
    stats;
    heroMove = { dx: 0, dy: 0 };
    heroMoveTo = null;
    focus = -1;
    focusGen = 0;
    respawnIn = 0;
    roads;
    mana = 0;
    tomesThisWave = 0;
    bastionLevels = { hp: 0, armor: 0, dps: 0 };
    hots = []; // potions: heal over time
    furyT = 0; // Scroll of fury buff
    itemCds = {};
    // 07-B hero effects
    stealthT = 0;
    empowerT = 0;
    empowerMult = 1;
    shield = 0;
    shieldT = 0;
    invulnT = 0;
    invulnBastion = false;
    /** Timed self-buff (07-D): extra attack speed, damage multiplier, move speed, armor, lifesteal. */
    buff = { t: 0, attackSpeed: 0, damage: 0, move: 0, armor: 0, lifesteal: 0, splash: 0, splashR: 0 };
    summonLife = new Float32Array(CAPACITY);
    vuln = new Float32Array(CAPACITY);
    vulnT = new Float32Array(CAPACITY);
    armorDown = new Float32Array(CAPACITY);
    armorDownT = new Float32Array(CAPACITY);
    heroDots = [];
    /** Per-enemy ability state: timers per ability, one-shot triggers fired, elite aura index (-1 = none). */
    ext = [];
    auraSpd = new Float32Array(CAPACITY);
    auraArm = new Float32Array(CAPACITY);
    cds = { Q: 0, W: 0, E: 0, R: 0 };
    facing = { x: 0, y: -1 };
    dash = null;
    missiles = [];
    zones = [];
    delayed = [];
    endless;
    diff;
    // ---------- co-op: per-player state swapped in and out of these fields ----------
    static PF = ['hero', 'heroId', 'stats', 'heroMove', 'heroMoveTo', 'focus', 'focusGen', 'respawnIn', 'mana', 'tomesThisWave', 'hots', 'furyT', 'itemCds',
        'stealthT', 'empowerT', 'empowerMult', 'shield', 'shieldT', 'invulnT', 'invulnBastion', 'buff', 'heroDots', 'cds', 'facing', 'dash', 'missiles', 'zones', 'delayed', 'gold'];
    slots = [];
    /** Player whose state is in the fields right now (0 in single player). */
    cur = 0;
    owner = new Int8Array(CAPACITY);
    evTag = 0;
    get playerCount() { return Math.max(1, this.slots.length); }
    saveSlot(p) { const o = this.slots[p] ?? (this.slots[p] = {}); for (const k of Game.PF)
        o[k] = this[k]; }
    loadSlot(p) { const o = this.slots[p]; for (const k of Game.PF)
        this[k] = o[k]; }
    tagEvents() { if (this.evTag > this.events.length)
        this.evTag = 0; for (let i = this.evTag; i < this.events.length; i++)
        if (this.events[i].p === undefined)
            this.events[i].p = this.cur; this.evTag = this.events.length; }
    /** Puts player p's state into the fields (read the HUD after `view(me)`). */
    view(p) { if (p === this.cur || !this.slots[p])
        return; this.tagEvents(); this.saveSlot(this.cur); this.loadSlot(p); this.cur = p; }
    /** Player who owns a hero or summon (0 otherwise). */
    ownerOf(id) { return this.owner[id] ?? 0; }
    /** Hero entity ids of all players. */
    heroIds() { if (this.slots.length <= 1)
        return [this.heroId]; this.saveSlot(this.cur); return this.slots.map(o => o.heroId); }
    heroClassOf(p) { const hs = (p === this.cur ? this.hero : this.slots[p]?.hero); return hs ? Object.keys(this.c.heroes).find(k => this.c.heroes[k] === hs.def) ?? '' : ''; }
    /** The player whose living hero is nearest to entity i (enemy logic then sees that hero as "the hero"). */
    nearestPlayer(i) {
        if (this.slots.length <= 1)
            return 0;
        const w = this.w;
        let best = this.cur, bd = Infinity;
        for (let p = 0; p < this.slots.length; p++) {
            const h = (p === this.cur ? this.heroId : this.slots[p].heroId);
            if (!w.alive[h])
                continue;
            const d = (w.x[h] - w.x[i]) ** 2 + (w.y[h] - w.y[i]) ** 2;
            if (d < bd) {
                bd = d;
                best = p;
            }
        }
        return best;
    }
    freshPlayer(c) {
        Object.assign(this, { heroMove: { dx: 0, dy: 0 }, heroMoveTo: null, focus: -1, focusGen: 0, respawnIn: 0, mana: 0, tomesThisWave: 0, hots: [], furyT: 0, itemCds: {},
            stealthT: 0, empowerT: 0, empowerMult: 1, shield: 0, shieldT: 0, invulnT: 0, invulnBastion: false, buff: { t: 0, attackSpeed: 0, damage: 0, move: 0, armor: 0, lifesteal: 0, splash: 0, splashR: 0 },
            heroDots: [], cds: { Q: 0, W: 0, E: 0, R: 0 }, facing: { x: 0, y: -1 }, dash: null, missiles: [], zones: [], delayed: [], gold: c.waves.startGold });
    }
    constructor(seed, heroClass, c = defaultContent, opts = {}) {
        this.seed = seed;
        this.chapter = chapters.find(x => x.id === (opts.chapter ?? 1)) ?? chapters[0];
        if (this.chapter.map !== 'map')
            c = { ...c, map: maps[this.chapter.map] ?? c.map };
        this.c = c;
        this.wave = this.chapter.waveOffset;
        this.lastWave = this.chapter.waveOffset + c.economy.waveCount;
        this.dt = 1 / c.combat.tickRate;
        this.endless = !!opts.endless;
        this.diff = c.difficulty[opts.difficulty ?? 'normal'] ?? c.difficulty.normal;
        this.rng = makeRng(seed);
        this.grid = new Grid(c.map.size, c.combat.gridCell);
        this.enemyTypes = Object.keys(c.enemies);
        this.roads = c.map.gates.map(g => g.road);
        this.nextWaveIn = c.combat.firstWaveDelay;
        this.buildObstacles();
        this.gold = c.waves.startGold;
        const w = this.w, m = c.map;
        const b = this.bastionId = w.spawn();
        w.kind[b] = KIND.bastion;
        w.team[b] = TEAM.defenders;
        w.x[b] = m.bastion.x;
        w.y[b] = m.bastion.y;
        w.r[b] = m.bastion.radius;
        w.maxHp[b] = w.hp[b] = c.bastion.hp * (this.diff.bastionHp ?? 1);
        w.armor[b] = c.bastion.armor;
        w.atkInt[b] = m.bastion.attackInterval;
        w.dmg[b] = c.bastion.dps * m.bastion.attackInterval;
        w.range[b] = m.bastion.attackRange;
        w.speed[b] = 0;
        // Co-op: opts.coop lists every player's hero (player 0 first); enemies get tougher per extra player.
        const classes = opts.coop?.length ? opts.coop : [heroClass];
        this.coopHp = 1 + c.combat.coopHpPerPlayer * (classes.length - 1);
        classes.forEach((cls, p) => {
            if (p > 0) {
                this.saveSlot(p - 1);
                this.freshPlayer(c);
            }
            const def = c.heroes[cls];
            if (!def)
                throw new Error(`unknown hero ${cls}`);
            this.hero = newHero(def, c, opts.autoLearn ?? false);
            const cr = opts.carry?.[p];
            if (cr && cr.heroClass === cls) {
                Object.assign(this.hero, structuredCloneLite(cr.hero));
                this.gold = cr.gold;
            }
            const h = this.heroId = w.spawn();
            this.owner[h] = p;
            w.kind[h] = KIND.hero;
            w.team[h] = TEAM.defenders;
            w.r[h] = c.combat.heroRadius;
            w.x[h] = m.heroSpawn.x + (p ? (p % 2 ? 2.4 : -2.4) * Math.ceil(p / 2) : 0);
            w.y[h] = m.heroSpawn.y;
            w.projSpeed[h] = def.range > 3 ? c.combat.heroProjectileSpeed : 0;
            this.syncHero(true);
            this.mana = this.stats.maxMana;
            this.cur = p;
        });
        if (classes.length > 1) {
            this.saveSlot(this.cur);
            this.loadSlot(0);
            this.cur = 0;
        }
        // The Bastion keeps its upgrades from the previous chapter.
        const bl = opts.carry?.[0]?.bastion;
        if (bl) {
            const cb = c.bastion;
            for (const u of ['hp', 'armor', 'dps'])
                this.bastionLevels[u] = bl[u] ?? 0;
            w.maxHp[b] = w.hp[b] = (cb.hp * (this.diff.bastionHp ?? 1)) + this.bastionLevels.hp * cb.hp * cb.upgrades.hp;
            w.armor[b] = cb.armor + this.bastionLevels.armor * cb.upgrades.armor;
            w.dmg[b] = cb.dps * (1 + this.bastionLevels.dps * cb.upgrades.dps) * m.bastion.attackInterval;
        }
    }
    coopHp = 1;
    /** Static obstacles in 8 m buckets (key: cx * 1000 + cy). */
    obs = new Map();
    buildObstacles() {
        for (const o of obstacles(this.c.map)) {
            for (let cx = Math.floor((o.x - o.r) / 8); cx <= Math.floor((o.x + o.r) / 8); cx++)
                for (let cy = Math.floor((o.y - o.r) / 8); cy <= Math.floor((o.y + o.r) / 8); cy++) {
                    const k = cx * 1000 + cy;
                    let l = this.obs.get(k);
                    if (!l)
                        this.obs.set(k, l = []);
                    if (!l.includes(o))
                        l.push(o);
                }
        }
    }
    /** Push a moving unit out of walls, houses and trees (heroes also out of the Bastion's outer wall). */
    unblock(i) {
        const w = this.w, l = this.obs.get(Math.floor(w.x[i] / 8) * 1000 + Math.floor(w.y[i] / 8));
        if (!l)
            return;
        const hero = w.kind[i] === KIND.hero || w.kind[i] === KIND.summon;
        for (const o of l) {
            if (o.heroOnly && !hero)
                continue;
            const dx = w.x[i] - o.x, dy = w.y[i] - o.y, rr = o.r + w.r[i], d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr)
                continue;
            const d = Math.sqrt(d2) || 1e-3;
            w.x[i] = o.x + (d2 ? dx / d : 1) * rr;
            w.y[i] = o.y + (d2 ? dy / d : 0) * rr;
        }
    }
    /** Everything a player takes to the next chapter: the hero's growth, items and gold (one entry per player). */
    carryOut() {
        const me = this.cur, n = this.slots.length > 1 ? this.slots.length : 1, out = [];
        for (let p = 0; p < n; p++) {
            this.view(p);
            const { def: _d, ...hero } = this.hero;
            out.push({ heroClass: this.heroClassOf(p), hero: structuredCloneLite(hero), gold: Math.floor(this.gold), bastion: { ...this.bastionLevels } });
        }
        this.view(me);
        return out;
    }
    push(cmd) { this.cmds.push(cmd); }
    /** Advances the simulation by one fixed tick. */
    step() {
        if (this.state !== 'playing')
            return;
        this.tick++;
        this.grid.rebuild(this.w); // first, so commands (casts) see this tick's positions
        this.evTag = this.events.length;
        const n = this.slots.length > 1 ? this.slots.length : 1, me = this.cur;
        this.applyCommands();
        this.view(0);
        this.waves();
        for (let p = 0; p < n; p++) {
            this.view(p);
            this.heroUpdate();
        }
        this.view(0);
        this.eliteAuras();
        for (let i = 0; i < this.w.n; i++) {
            if (!this.w.alive[i])
                continue;
            if (this.w.kind[i] === KIND.enemy) {
                this.view(this.nearestPlayer(i));
                this.enemyUpdate(i);
            }
            else if (this.w.kind[i] === KIND.summon) {
                this.view(this.owner[i]);
                this.summonUpdate(i);
            }
            else if (this.w.kind[i] === KIND.bastion) {
                this.view(0);
                this.bastionUpdate(i);
            }
        }
        this.separate();
        this.updateProjectiles();
        for (let p = 0; p < n; p++) {
            this.view(p);
            this.updateSkills();
        }
        this.checkEnd();
        this.view(me);
        this.tagEvents();
    }
    /** Runs n ticks; returns and clears the events produced. */
    run(n) { for (let i = 0; i < n && this.state === 'playing'; i++)
        this.step(); const e = this.events; this.events = []; return e; }
    enemyCountAlive() { let k = 0; for (let i = 0; i < this.w.n; i++)
        if (this.w.alive[i] && this.w.kind[i] === KIND.enemy)
            k++; return k; }
    /** FNV-1a over positions, health and economy: equal for equal seed + commands (spec 04 §7). */
    stateHash() {
        let h = 0x811c9dc5;
        const mix = (v) => { h ^= v & 0xffff; h = Math.imul(h, 0x01000193); h ^= v >>> 16; h = Math.imul(h, 0x01000193); };
        const f = new Float32Array(1), u = new Uint32Array(f.buffer);
        const put = (x) => { f[0] = x; mix(u[0]); };
        for (let i = 0; i < this.w.n; i++)
            if (this.w.alive[i]) {
                mix(i);
                put(this.w.x[i]);
                put(this.w.y[i]);
                put(this.w.hp[i]);
            }
        if (this.slots.length > 1) {
            this.saveSlot(this.cur);
            for (const o of this.slots) {
                put(o.gold);
                mix(o.hero.level);
            }
        } // every player, whoever is viewing
        else {
            put(this.gold);
            mix(this.hero.level);
        }
        mix(this.wave);
        mix(this.tick);
        return (h >>> 0).toString(16);
    }
    // ---------- commands ----------
    applyCommands() {
        for (const c of this.cmds) {
            this.view(c.p ?? 0);
            if (c.t === 'move') {
                this.heroMove = { dx: c.dx, dy: c.dy };
                if (c.dx || c.dy) {
                    this.heroMoveTo = null;
                    this.focus = -1;
                }
            }
            else if (c.t === 'moveTo') {
                this.heroMoveTo = { x: c.x, y: c.y };
                this.focus = -1;
            }
            else if (c.t === 'attack') {
                if (this.w.alive[c.target] && this.w.team[c.target] === TEAM.enemies) {
                    this.focus = c.target;
                    this.focusGen = this.w.gen[c.target];
                    this.heroMoveTo = null;
                }
            }
            else if (c.t === 'callWave' && (this.endless || this.wave < this.lastWave)) {
                const bonus = E.earlyCallBonus(this.nextWaveIn, this.c.economy);
                if (bonus) {
                    this.gold += bonus;
                    this.events.push({ t: 'gold', amount: bonus, reason: 'earlyCall' });
                }
                this.nextWaveIn = 0;
            }
            else if (c.t === 'speed') {
                this.speed = Math.max(1, Math.min(3, Math.round(c.v)));
                this.events.push({ t: 'speed', v: this.speed });
            }
            else if (c.t === 'cast')
                this.cast(c.key, c.x, c.y);
            else if (c.t === 'talent') {
                if (pickTalent(this.hero, c.tier, c.choice, this.c)) {
                    this.syncHero(false);
                    this.events.push({ t: 'talentPicked', tier: c.tier, choice: c.choice });
                }
            }
            else if (c.t === 'pointToStat') {
                if (pointToStat(this.hero, c.stat, this.c))
                    this.syncHero(false);
            }
            else if (c.t === 'buy')
                this.buy(c.item);
            else if (c.t === 'sell')
                this.sell(c.slot);
            else if (c.t === 'use')
                this.use(c.slot);
            else if (c.t === 'toBackpack')
                this.toBackpack(c.slot);
            else if (c.t === 'fromBackpack')
                this.fromBackpack(c.slot);
            else if (c.t === 'buyTome')
                this.buyTome();
            else if (c.t === 'buyBook')
                this.buyBook(c.id);
            else if (c.t === 'buyStat')
                this.buyStat(c.stat, c.amount);
            else if (c.t === 'bastion')
                this.upgradeBastion(c.upgrade);
            else if (c.t === 'learn') {
                if (learn(this.hero, c.key, this.c))
                    this.events.push({ t: 'learned', key: c.key, level: this.hero.skills[c.key] });
            }
        }
        this.cmds.length = 0;
    }
    // ---------- waves (GDD §6) ----------
    waves() {
        const c = this.c;
        if (this.endless || this.wave < this.lastWave) {
            this.nextWaveIn -= this.dt;
            if (this.nextWaveIn <= 0)
                this.startWave();
        }
        if (!this.queue.length)
            return;
        for (const s of this.queue)
            s.at -= this.dt;
        let alive = this.enemyCountAlive();
        while (this.queue.length && this.queue[0].at <= 0 && alive < c.combat.maxEnemiesOnMap) {
            this.spawnEnemy(this.queue.shift());
            alive++;
        }
    }
    startWave() {
        const c = this.c, ec = c.economy;
        const me = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
        for (let p = 0; p < n; p++) { // every player: interest on savings, then the wave bonus; tome limit resets
            this.view(p);
            if (this.wave > this.chapter.waveOffset) {
                const i = E.interest(this.gold, this.wave, ec), b = Math.round(E.waveBonus(this.wave, ec) * (this.chapter.goldMult ?? 1));
                this.gold += i + b;
                if (i)
                    this.events.push({ t: 'gold', amount: i, reason: 'interest' });
                this.events.push({ t: 'gold', amount: b, reason: 'wave' });
            }
            this.tomesThisWave = 0;
        }
        this.view(me);
        const w = ++this.wave;
        this.nextWaveIn = w < this.lastWave || this.endless ? this.diff.waveInterval : Infinity;
        const dirs = [...c.waves.directions].reverse().find(d => w >= d.fromWave);
        const open = c.map.gateOrder.slice(0, dirs.count).map(id => c.map.gates.findIndex(g => g.id === id));
        const pool = this.enemyTypes.map((id, i) => ({ i, d: c.enemies[id] })).filter(e => !e.d.boss && e.d.fromWave <= w);
        const total = pool.reduce((a, e) => a + e.d.weight, 0);
        const ee = this.diff.extraEliteEvery;
        const elite = E.isElite(w, ec) || (!!ee && w % ee === 0 && !E.isBossWave(w, ec)), perGate = new Map();
        const pushSpawn = (type) => {
            const gate = open[Math.floor(this.rng() * open.length)];
            const k = perGate.get(gate) ?? 0;
            perGate.set(gate, k + 1);
            this.queue.push({ at: k * c.combat.spawnStagger, type, gate, elite });
        };
        for (let k = 0, n = E.enemyCount(w, ec); k < n; k++) {
            let r = this.rng() * total, pick = pool[0];
            for (const e of pool) {
                r -= e.d.weight;
                if (r <= 0) {
                    pick = e;
                    break;
                }
            }
            pushSpawn(pick.i);
        }
        // Boss waves; in endless mode bosses repeat in a cycle after the last campaign boss.
        const bossWaves = Object.keys(c.waves.bosses).map(Number).sort((a, b) => a - b), last = bossWaves[bossWaves.length - 1];
        const bw = w <= last ? w : E.isBossWave(w, ec) ? bossWaves[((w / ec.enemies.bossEvery) - 1) % bossWaves.length] : -1;
        const bossType = this.enemyTypes.findIndex(id => c.enemies[id].boss === bw);
        if (bossType >= 0)
            pushSpawn(bossType);
        this.queue.sort((a, b) => a.at - b.at);
        this.events.push({ t: 'waveStarted', wave: w, gates: open.map(g => c.map.gates[g].id), boss: bossType >= 0 ? this.enemyTypes[bossType] : undefined });
    }
    spawnEnemy(s) {
        const c = this.c, ec = c.economy, w = this.w, wave = this.wave;
        const d = c.enemies[this.enemyTypes[s.type]];
        const id = this.lastSpawned = w.spawn(), road = this.roads[s.gate];
        const boss = c.waves.bosses[String(d.boss)];
        w.kind[id] = KIND.enemy;
        w.team[id] = TEAM.enemies;
        w.type[id] = s.type;
        w.gate[id] = s.gate;
        w.wp[id] = 1;
        w.x[id] = road[0][0] + (this.rng() - 0.5) * 2;
        w.y[id] = road[0][1] + (this.rng() - 0.5) * 2;
        w.r[id] = d.radius;
        w.speed[id] = d.speed;
        w.range[id] = d.range;
        w.atkInt[id] = d.attackInterval;
        w.projSpeed[id] = d.projectileSpeed ?? 0;
        const eliteHp = s.elite ? ec.enemies.eliteHpMult : 1, eliteDmg = s.elite ? ec.enemies.eliteDmgMult : 1;
        // Beyond the campaign (endless mode) enemies grow faster; difficulty scales HP and damage.
        // Later chapters add their own growth over waves past the first campaign; endless growth only past this game's last wave.
        const ch = this.chapter, inCh = Math.max(0, Math.min(wave, this.lastWave) - ec.waveCount), over = Math.max(0, wave - this.lastWave);
        const dh = (ch.hpMult ?? 1) * this.diff.enemyHp * this.coopHp * (ch.hpGrowth ?? 1) ** inCh * ec.endless.extraHpGrowth ** over, dd = (ch.dmgMult ?? 1) * this.diff.enemyDmg * (ch.dmgGrowth ?? 1) ** inCh * ec.endless.extraDmgGrowth ** over;
        const bossScale = boss ? E.hpMult(wave, ec) / E.hpMult(d.boss, ec) : 1;
        w.maxHp[id] = w.hp[id] = (boss ? boss.hp * bossScale : c.waves.enemyBase.hp * d.hpMult * E.hpMult(wave, ec) * eliteHp) * dh;
        w.dmg[id] = c.waves.enemyBase.damage * d.dmgMult * E.dmgMult(wave, ec) * eliteDmg * dd;
        w.armor[id] = d.armor + E.armorBonus(wave, ec) + (ch.armor ?? 0);
        w.flags[id] = (s.elite ? FLAG.elite : 0) | (boss ? FLAG.boss : 0) | (d.buildingsOnly ? FLAG.buildingsOnly : 0);
        w.gold[id] = Math.round((boss ? E.bossGold(d.boss, ec) : E.killGold(wave, d.rewardMult, s.elite, ec)) * this.diff.gold * (ch.goldMult ?? 1));
        w.xp[id] = Math.round((boss ? boss.xp : E.killXp(wave, s.elite, ec)) * (ch.xpMult ?? 1));
        const ab = d.abilities ?? [];
        this.ext[id] = { t: ab.map(a => ('every' in a ? a.every * (0.5 + 0.5 * this.rng()) : 0)), fired: ab.map(() => false),
            aura: s.elite ? Math.floor(this.rng() * c.combat.eliteAuras.length) : -1, hard: 0, hardArmor: 0 };
    }
    /** Spawns a unit next to (x, y) that continues along the same road (boss summons). */
    spawnBeside(type, x, y, gate, wp, elite) {
        const t = this.enemyTypes.indexOf(type);
        this.spawnEnemy({ at: 0, type: t, gate, elite });
        const id = this.lastSpawned, a = this.rng() * Math.PI * 2;
        this.w.x[id] = x + Math.cos(a) * 2.5;
        this.w.y[id] = y + Math.sin(a) * 2.5;
        this.w.wp[id] = wp;
    }
    /** Read-only view of transient shapes for debug drawing (projectiles, skill missiles, zones). */
    shapesCache = null;
    /** Shapes for renderers; rebuilt once per tick (render frames between ticks reuse it — fewer allocations). */
    debugShapes() {
        if (!this.shapesCache || this.shapesCache.tick !== this.tick)
            this.shapesCache = { tick: this.tick, v: this.buildShapes() };
        return this.shapesCache.v;
    }
    buildShapes() {
        return {
            projectiles: this.projectiles.map(p => ({ x: p.x, y: p.y })),
            missiles: this.missiles.map(m => ({ x: m.x, y: m.y, r: m.explodeR ? 0.5 : 0.25 })),
            zones: this.zones.map(z => ({ x: z.x, y: z.y, r: z.r })),
            delayed: this.delayed.map(d => ({ x: d.ctx.x, y: d.ctx.y, t: d.t })),
        };
    }
    /** Read-only: area attacks of bosses that are about to go off (stomp, fire ring), for on-ground warnings.
     *  k grows 0 → 1 over the last `lead` seconds; 1 = ready (a stomp waits for the hero to come in range). */
    telegraphs(lead = 1.2) {
        const out = [], w = this.w;
        for (let i = 0; i < w.n; i++) {
            const e = this.ext[i];
            if (!e || !w.alive[i] || w.kind[i] !== KIND.enemy)
                continue;
            const list = this.c.enemies[this.enemyTypes[w.type[i]]]?.abilities ?? [];
            list.forEach((a, k) => { if ((a.type === 'stomp' || a.type === 'fire_ring') && e.t[k] < lead)
                out.push({ x: w.x[i], y: w.y[i], r: a.radius, k: Math.min(1, 1 - e.t[k] / lead) }); });
        }
        return out;
    }
    /** Rebuilds the neighbour grid now (tools and tests that act outside step()). */
    refreshGrid() { this.grid.rebuild(this.w); }
    /** Test/tooling helper: puts an enemy of `type` at (x, y) with the current wave's stats. */
    spawnEnemyAt(type, x, y) {
        const t = this.enemyTypes.indexOf(type);
        if (t < 0)
            throw new Error(`unknown enemy ${type}`);
        const wave = this.wave;
        if (!this.wave)
            this.wave = 1;
        this.spawnEnemy({ at: 0, type: t, gate: 0, elite: false });
        this.wave = wave;
        const last = this.lastSpawned;
        this.w.x[last] = x;
        this.w.y[last] = y;
        this.w.wp[last] = 99;
        return last;
    }
    lastSpawned = -1;
    // ---------- units ----------
    moveToward(id, tx, ty, speed) {
        const w = this.w, dx = tx - w.x[id], dy = ty - w.y[id], d = Math.hypot(dx, dy);
        if (d < 1e-6)
            return 0;
        const s = Math.min(d, speed * this.dt);
        w.x[id] += dx / d * s;
        w.y[id] += dy / d * s;
        return d;
    }
    nearest(id, radius, team, pred) {
        const w = this.w;
        let best = -1, bd = Infinity;
        this.grid.query(w.x[id], w.y[id], radius + 3, j => {
            if (!w.alive[j] || w.team[j] !== team || (pred && !pred(j)))
                return;
            const g = w.gap(id, j);
            if (g <= radius && g < bd) {
                bd = g;
                best = j;
            }
        });
        return best;
    }
    attack(id, t) {
        const w = this.w;
        w.atkCd[id] = w.atkInt[id];
        let dmg = w.dmg[id], crit = false, bounces = 0, share = 0, spl = 0, splR = 0;
        if (id === this.heroId) {
            const fury = this.furyT > 0 ? this.furyBuff() : null;
            if (fury) {
                dmg *= 1 + fury.damageMult;
                w.atkCd[id] = w.atkInt[id] / (1 + fury.attackSpeed);
            }
            if (this.empowerT > 0) {
                dmg *= this.empowerMult;
                this.empowerT = 0;
            }
            if (this.buff.t > 0) {
                dmg *= 1 + this.buff.damage;
                w.atkCd[id] = w.atkCd[id] / (1 + this.buff.attackSpeed);
            }
            this.stealthT = 0; // attacking reveals the hero
            if (this.rng() < this.stats.crit) {
                dmg *= this.stats.critMult;
                crit = true;
            }
            bounces = this.stats.ricochetBounces;
            share = this.stats.ricochetShare;
            const bs = this.buff.t > 0 ? this.buff.splash : 0;
            spl = Math.min(0.9, this.stats.splash + bs);
            splR = Math.max(this.stats.splashRadius, this.buff.t > 0 ? this.buff.splashR : 0);
            const p = this.passive('stunChance');
            if (p && w.stun[t] > 0)
                dmg *= 1 + p.a.bonusVsStunned[p.level - 1];
            if (p && this.rng() < p.a.stunChance[p.level - 1])
                this.applyStun(t, p.a.stunDuration ?? 0.6);
        }
        const ranged = w.projSpeed[id] > 0;
        this.events.push({ t: 'attack', source: id, target: t, ranged });
        if (ranged)
            this.projectiles.push({ x: w.x[id], y: w.y[id], target: t, gen: w.gen[t], dmg, speed: w.projSpeed[id], source: id, crit, bounces, share, hit: [t], splash: spl, splashR: splR });
        else {
            const tx = w.x[t], ty = w.y[t];
            this.damage(t, dmg, id, crit);
            if (spl > 0 && splR > 0) {
                this.forEnemiesIn(tx, ty, splR, j => { if (j !== t)
                    this.damage(j, dmg * spl, id); });
                if (!this.hero.def.cleave || spl > this.hero.def.cleave.share)
                    this.events.push({ t: 'splash', x: tx, y: ty, r: splR });
            } // splash: cleave, items, buffs
        }
    }
    /** Applies armor (GDD §4.1), lifesteal, and handles death. Returns damage dealt. */
    damage(t, raw, source, crit = false, skill = false) {
        const w = this.w;
        if (!w.alive[t])
            return 0;
        if (w.kind[t] === KIND.hero && t !== this.heroId) {
            const back = this.cur;
            this.view(this.owner[t]);
            const d = this.damage(t, raw, source, crit, skill);
            this.view(back);
            return d;
        }
        if (this.invulnT > 0 && (t === this.heroId || (t === this.bastionId && this.invulnBastion)))
            return 0;
        let armor = w.armor[t] + (w.kind[t] === KIND.enemy ? this.auraArm[t] - (this.armorDownT[t] > 0 ? this.armorDown[t] : 0) : 0) + (t === this.heroId && this.buff.t > 0 ? this.buff.armor : 0);
        if (w.kind[t] === KIND.enemy && this.vulnT[t] > 0)
            raw *= 1 + this.vuln[t];
        if (skill && w.kind[t] === KIND.enemy)
            armor *= 1 - (this.c.enemies[this.enemyTypes[w.type[t]]].skillArmorPierce ?? 0);
        let dealt = raw * (1 - E.armorReduction(Math.max(armor, -10), this.c.economy));
        if (t === this.heroId && this.shieldT > 0 && this.shield > 0) {
            const a = Math.min(this.shield, dealt);
            this.shield -= a;
            dealt -= a;
        }
        w.hp[t] -= dealt;
        this.events.push({ t: 'damage', target: t, amount: dealt, crit, source });
        const ls = this.stats.lifesteal + (this.buff.t > 0 ? this.buff.lifesteal : 0);
        if (!skill && source === this.heroId && ls > 0 && w.alive[source])
            w.hp[source] = Math.min(w.maxHp[source], w.hp[source] + dealt * ls);
        if (w.hp[t] <= 0)
            this.die(t);
        return dealt;
    }
    die(id) {
        const w = this.w, c = this.c;
        w.hp[id] = 0;
        this.events.push({ t: 'death', id, kind: w.kind[id], type: w.kind[id] === KIND.enemy ? this.enemyTypes[w.type[id]] : '', x: w.x[id], y: w.y[id] });
        if (w.kind[id] === KIND.enemy) {
            const boom = this.enemyDef(id).abilities?.find(a => a.type === 'explode');
            if (boom && boom.type === 'explode')
                this.explode(id, boom, true);
            this.kills++;
            this.gold += w.gold[id];
            this.events.push({ t: 'gold', amount: w.gold[id], reason: w.flags[id] & FLAG.boss ? 'boss' : 'kill', x: w.x[id], y: w.y[id] });
            const back = this.cur, n = this.slots.length > 1 ? this.slots.length : 1;
            for (let p = 0; p < n; p++) { // experience to every hero near the kill
                this.view(p);
                const h = this.heroId;
                if (w.alive[h] && w.dist(h, id) <= c.combat.xpShareRadius) {
                    const before = this.hero.level, ups = addXp(this.hero, w.xp[id], c);
                    if (ups) {
                        this.syncHero(false);
                        for (let l = before + 1; l <= this.hero.level; l++)
                            this.events.push({ t: 'levelUp', level: l });
                    }
                }
            }
            this.view(back);
            w.remove(id);
        }
        else if (w.kind[id] === KIND.summon) {
            w.remove(id);
        }
        else if (w.kind[id] === KIND.hero) {
            w.alive[id] = 0; // the hero id is never reused
            this.respawnIn = Math.min(c.combat.respawnCap, c.combat.respawnBase + c.combat.respawnPerLevel * this.hero.level);
            this.events.push({ t: 'heroDied', respawnIn: this.respawnIn });
        }
        else if (w.kind[id] === KIND.bastion) {
            w.alive[id] = 0;
            this.state = 'lost';
            this.events.push({ t: 'gameOver', won: false, wave: this.wave });
        }
    }
    /** Copies derived hero stats into the world; on level-up the hero keeps the HP it had plus the gain. */
    syncHero(full) {
        const w = this.w, h = this.heroId, s = this.stats = heroStats(this.hero, this.c), d = this.hero.def;
        const oldMax = w.maxHp[h];
        w.maxHp[h] = s.hp;
        w.hp[h] = full ? s.hp : Math.min(s.hp, w.hp[h] + Math.max(0, s.hp - oldMax));
        w.dmg[h] = s.damage;
        w.armor[h] = s.armor;
        w.range[h] = d.range;
        w.atkInt[h] = s.interval / (1 + s.attackSpeed);
        w.speed[h] = s.moveSpeed;
        this.mana = Math.min(this.mana, s.maxMana);
    }
    heroUpdate() {
        const w = this.w, h = this.heroId, c = this.c;
        if (!w.alive[h]) {
            if (this.state !== 'playing')
                return;
            this.respawnIn -= this.dt;
            if (this.respawnIn <= 0) {
                w.alive[h] = 1;
                w.hp[h] = w.maxHp[h];
                w.x[h] = c.map.heroSpawn.x;
                w.y[h] = c.map.heroSpawn.y;
                this.heroMoveTo = null;
                this.focus = -1;
                this.events.push({ t: 'heroRespawned' });
            }
            return;
        }
        const f = c.map.fountain, inFountain = Math.hypot(w.x[h] - f.x, w.y[h] - f.y) <= f.radius + 2; // stand at the basin's rim
        // At the fountain: a strong heal (a share of max health and mana per second) on top of boosted regeneration.
        const fh = inFountain ? (f.healPct ?? 0) : 0;
        w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + (this.stats.hpRegen * (inFountain ? f.regenMult : 1) + w.maxHp[h] * fh) * this.dt);
        w.atkCd[h] -= this.dt;
        this.mana = Math.min(this.stats.maxMana, this.mana + (this.stats.manaRegen * (inFountain ? f.regenMult : 1) + this.stats.maxMana * fh) * this.dt);
        for (const o of this.hots) {
            const k = Math.min(this.dt, o.t);
            w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + o.hp * k);
            this.mana = Math.min(this.stats.maxMana, this.mana + o.mana * k);
            o.t -= this.dt;
        }
        this.hots = this.hots.filter(o => o.t > 1e-9);
        if (this.furyT > 0)
            this.furyT -= this.dt;
        if (w.slowT[h] > 0)
            w.slowT[h] -= this.dt;
        for (const d of this.heroDots) {
            this.damage(h, d.dps * Math.min(this.dt, d.t), -1);
            d.t -= this.dt;
        }
        this.heroDots = this.heroDots.filter(d => d.t > 1e-9);
        if (!w.alive[h])
            return;
        for (const k of ['Q', 'W', 'E', 'R'])
            if (this.cds[k] > 0)
                this.cds[k] -= this.dt;
        for (const k in this.itemCds)
            if (this.itemCds[k] > 0)
                this.itemCds[k] -= this.dt;
        for (const k of ['stealthT', 'empowerT', 'shieldT', 'invulnT'])
            if (this[k] > 0)
                this[k] -= this.dt;
        if (this.buff.t > 0)
            this.buff.t -= this.dt;
        const runSpeed = w.speed[h] + (this.buff.t > 0 ? this.buff.move : 0);
        if (this.dash) {
            this.dashStep();
            return;
        }
        if (w.stun[h] > 0) {
            w.stun[h] -= this.dt;
            return;
        }
        let { dx, dy } = this.heroMove, moving = false;
        const l = Math.hypot(dx, dy);
        if (l > 0) {
            if (l > 1) {
                dx /= l;
                dy /= l;
            }
            const hs = runSpeed * (w.slowT[h] > 0 ? 1 - w.slow[h] : 1);
            w.x[h] += dx * hs * this.dt;
            w.y[h] += dy * hs * this.dt;
            moving = true;
            const fl = Math.hypot(dx, dy);
            this.facing = { x: dx / fl, y: dy / fl };
        }
        else if (this.heroMoveTo) {
            if (this.moveToward(h, this.heroMoveTo.x, this.heroMoveTo.y, runSpeed) < 0.2)
                this.heroMoveTo = null;
            else
                moving = true;
        }
        // GDD §5: standing hero chases enemies within range + 6 m; a moving hero only hits what is already in range.
        let t = this.focus >= 0 && w.alive[this.focus] && w.gen[this.focus] === this.focusGen ? this.focus : -1;
        if (t < 0) {
            this.focus = -1;
            const look = moving ? w.range[h] : w.range[h] + c.combat.heroChaseExtra;
            t = w.validTarget(h);
            if (t < 0 || w.gap(h, t) > look) {
                t = this.nearest(h, look, TEAM.enemies);
                w.setTarget(h, t);
            }
        }
        if (t < 0)
            return;
        if (w.gap(h, t) <= w.range[h]) {
            if (w.atkCd[h] <= 0)
                this.attack(h, t);
        }
        else if (!moving)
            this.moveToward(h, w.x[t], w.y[t], runSpeed);
    }
    enemyUpdate(id) {
        const w = this.w, c = this.c, b = this.bastionId;
        w.atkCd[id] -= this.dt;
        if (w.slowT[id] > 0)
            w.slowT[id] -= this.dt;
        if (w.stun[id] > 0) {
            w.stun[id] -= this.dt;
            return;
        }
        const def = this.enemyDef(id);
        if (def.abilities) {
            this.enemyAbilities(id, def.abilities);
            if (!w.alive[id])
                return;
        }
        let slow = w.slowT[id] > 0 ? w.slow[id] : 0;
        if (slow < (def.slowResist ?? 0))
            slow = 0;
        slow *= def.slowMult ?? 1;
        const sp = w.speed[id] * (1 - slow) * (1 + this.auraSpd[id]);
        const buildingsOnly = (w.flags[id] & FLAG.buildingsOnly) !== 0;
        let t = w.validTarget(id);
        if (t >= 0 && t !== b && w.gap(id, t) > c.combat.enemyAggroRadius + 3)
            t = -1; // lost the hero
        if (t === this.heroId && this.stealthT > 0)
            t = -1; // the hero vanished
        // The hero comes first: an enemy busy with the Bastion or a summon turns on the hero when the hero is nearer.
        if (!buildingsOnly && t >= 0 && (t === b || w.kind[t] === KIND.summon)) {
            const hh = this.heroId;
            if (w.alive[hh] && this.stealthT <= 0) {
                const gh = w.gap(id, hh);
                if (gh <= c.combat.enemyAggroRadius && gh < w.gap(id, t)) {
                    t = hh;
                    w.setTarget(id, t);
                }
            }
        }
        if (this.vulnT[id] > 0)
            this.vulnT[id] -= this.dt;
        if (this.armorDownT[id] > 0)
            this.armorDownT[id] -= this.dt;
        if (t < 0) {
            if (!buildingsOnly)
                t = this.nearest(id, c.combat.enemyAggroRadius, TEAM.defenders, j => (w.kind[j] === KIND.hero && this.stealthT <= 0) || w.kind[j] === KIND.summon);
            if (t < 0 && w.gap(id, b) <= w.range[id] + 1)
                t = b;
            w.setTarget(id, t);
        }
        if (t >= 0) {
            if (w.gap(id, t) <= w.range[id]) {
                if (w.atkCd[id] <= 0)
                    this.attack(id, t);
            }
            else
                this.moveToward(id, w.x[t], w.y[t], sp);
            return;
        }
        const road = this.roads[w.gate[id]], p = road[w.wp[id]];
        if (p) {
            if (this.moveToward(id, p[0], p[1], sp) < 1)
                w.wp[id]++;
        }
        else
            this.moveToward(id, w.x[b], w.y[b], sp);
    }
    bastionUpdate(id) {
        const w = this.w, h = this.heroId;
        const aura = w.alive[h] && w.dist(h, id) - w.r[id] <= 8 ? this.stats.bastionArmorAura : 0;
        w.armor[id] = this.c.bastion.armor + this.bastionLevels.armor * this.c.bastion.upgrades.armor + aura;
        w.atkCd[id] -= this.dt;
        if (w.atkCd[id] > 0)
            return;
        const t = this.nearest(id, w.range[id], TEAM.enemies);
        if (t >= 0)
            this.attack(id, t);
    }
    separate() {
        const w = this.w, half = this.c.map.size / 2;
        for (let i = 0; i < w.n; i++) {
            if (!w.alive[i] || w.speed[i] === 0)
                continue;
            this.grid.query(w.x[i], w.y[i], 3, j => {
                if (j <= i || !w.alive[j])
                    return;
                const dx = w.x[j] - w.x[i], dy = w.y[j] - w.y[i], rr = w.r[i] + w.r[j], d2 = dx * dx + dy * dy;
                if (d2 >= rr * rr || d2 < 1e-8)
                    return;
                const d = Math.sqrt(d2), push = (rr - d) / d;
                if (w.speed[j] === 0) {
                    w.x[i] -= dx * push;
                    w.y[i] -= dy * push;
                    return;
                } // buildings do not move
                w.x[i] -= dx * push / 2;
                w.y[i] -= dy * push / 2;
                w.x[j] += dx * push / 2;
                w.y[j] += dy * push / 2;
            });
            this.unblock(i);
            w.x[i] = Math.max(-half, Math.min(half, w.x[i]));
            w.y[i] = Math.max(-half, Math.min(half, w.y[i]));
        }
    }
    updateProjectiles() {
        const w = this.w, keep = [];
        for (const p of this.projectiles) {
            const t = p.target;
            if (!w.alive[t] || w.gen[t] !== p.gen)
                continue;
            const dx = w.x[t] - p.x, dy = w.y[t] - p.y, d = Math.hypot(dx, dy), s = p.speed * this.dt;
            if (d > s + w.r[t]) {
                p.x += dx / d * s;
                p.y += dy / d * s;
                keep.push(p);
                continue;
            }
            if (this.slots.length > 1)
                this.view(w.team[p.source] === TEAM.defenders && w.kind[p.source] !== KIND.bastion ? this.owner[p.source] : this.nearestPlayer(t)); // credit the shooter's player
            const tx = w.x[t], ty = w.y[t];
            this.damage(t, p.dmg, p.source, p.crit);
            if (p.splash && p.splashR) {
                const sp = p.splash;
                this.forEnemiesIn(tx, ty, p.splashR, j => { if (j !== t)
                    this.damage(j, p.dmg * sp, p.source); });
                this.events.push({ t: 'splash', x: tx, y: ty, r: p.splashR });
            }
            if (p.bounces > 0) { // archer «Рикошет»: bounce to the nearest enemy not hit yet, within 6 m
                let best = -1, bd = 6;
                this.grid.query(tx, ty, 6, j => {
                    if (!w.alive[j] || w.team[j] !== TEAM.enemies || p.hit.includes(j))
                        return;
                    const dd = Math.hypot(w.x[j] - tx, w.y[j] - ty);
                    if (dd < bd) {
                        bd = dd;
                        best = j;
                    }
                });
                if (best >= 0)
                    keep.push({ ...p, x: tx, y: ty, target: best, gen: w.gen[best], dmg: p.dmg * p.share, crit: false, bounces: p.bounces - 1, hit: [...p.hit, best], splash: 0, splashR: 0 });
            }
        }
        this.projectiles = keep;
    }
    // ---------- abilities (spec 04 §4: abilities are data + an effect library) ----------
    ability(key) { return this.hero.def.abilities.find(a => a.key === key); }
    manaCost(key) { const a = this.ability(key), l = this.hero.skills[key] ?? 0; return a?.mana && l ? a.mana[l - 1] : 0; }
    canCast(key) {
        const a = this.ability(key), l = this.hero.skills[key] ?? 0;
        return !!a?.effects && l > 0 && this.cds[key] <= 0 && this.mana >= this.manaCost(key) && this.w.alive[this.heroId] === 1 && this.w.stun[this.heroId] <= 0 && !this.dash;
    }
    passive(field) { const a = this.hero.def.abilities.find(x => x[field]); const level = a ? this.hero.skills[a.key] ?? 0 : 0; return a && level ? { a, level } : null; }
    lv(v, ctx) {
        if (v === undefined)
            return 0;
        if (v === 'damage')
            return ctx.a.damage[ctx.level - 1];
        return Array.isArray(v) ? v[ctx.level - 1] : v;
    }
    applyStun(id, d) { const w = this.w; w.stun[id] = Math.max(w.stun[id], w.flags[id] & FLAG.boss ? d * this.c.combat.bossStunMult : d); }
    applySlow(id, amount, d) { const w = this.w; if (amount >= w.slow[id] || w.slowT[id] <= 0) {
        w.slow[id] = amount;
        w.slowT[id] = Math.max(w.slowT[id], d);
    } }
    forEnemiesIn(x, y, r, fn) {
        const w = this.w;
        this.grid.query(x, y, r + 3, j => { if (w.alive[j] && w.team[j] === TEAM.enemies && Math.hypot(w.x[j] - x, w.y[j] - y) <= r + w.r[j])
            fn(j); });
    }
    bestCluster(range) {
        const w = this.w, h = this.heroId;
        let best = -1, bs = 0;
        this.grid.query(w.x[h], w.y[h], range + 3, i => {
            if (!w.alive[i] || w.team[i] !== TEAM.enemies || w.dist(h, i) > range)
                return;
            let s = w.flags[i] & FLAG.boss ? 4 : 1;
            this.grid.query(w.x[i], w.y[i], 4, j => { if (j !== i && w.alive[j] && w.team[j] === TEAM.enemies && w.dist(i, j) <= 4)
                s++; });
            if (s > bs) {
                bs = s;
                best = i;
            }
        });
        return best >= 0 ? { x: w.x[best], y: w.y[best] } : null;
    }
    cast(key, ax, ay) {
        const a = this.ability(key), level = this.hero.skills[key] ?? 0, w = this.w, h = this.heroId;
        const fail = (reason) => { this.events.push({ t: 'castFailed', key, reason }); return false; };
        if (a && !a.effects)
            return fail('passive');
        if (!a?.effects || !level)
            return fail('notLearned');
        if (!w.alive[h] || w.stun[h] > 0 || this.dash)
            return fail('disabled');
        if (this.cds[key] > 0)
            return fail('cooldown');
        if (this.mana < this.manaCost(key))
            return fail('mana');
        const hx = w.x[h], hy = w.y[h];
        let x = hx, y = hy, dx = this.facing.x, dy = this.facing.y;
        const aimAt = (tx, ty) => { const l = Math.hypot(tx - hx, ty - hy); if (l > 1e-3) {
            dx = (tx - hx) / l;
            dy = (ty - hy) / l;
        } };
        if (a.target === 'direction') {
            if (ax !== undefined && ay !== undefined)
                aimAt(ax, ay);
            else {
                const t = this.nearest(h, 12, TEAM.enemies);
                if (t >= 0)
                    aimAt(w.x[t], w.y[t]);
            }
        }
        else if (a.target === 'away') {
            const t = this.nearest(h, 8, TEAM.enemies);
            if (t >= 0)
                aimAt(2 * hx - w.x[t], 2 * hy - w.y[t]);
            else {
                dx = -dx;
                dy = -dy;
            }
        }
        else if (a.target === 'cluster') {
            const range = a.range ?? 12;
            const p = ax !== undefined && ay !== undefined ? { x: ax, y: ay } : this.bestCluster(range) ?? { x: hx + dx * 4, y: hy + dy * 4 };
            const l = Math.hypot(p.x - hx, p.y - hy), k = l > range ? range / l : 1;
            x = hx + (p.x - hx) * k;
            y = hy + (p.y - hy) * k;
        }
        this.mana -= this.manaCost(key);
        this.cds[key] = a.cooldown[level - 1] * (1 - this.stats.cdr) * Math.max(0.2, 1 + talentAbilityMods(this.hero, key).cooldown);
        this.facing = { x: dx, y: dy };
        this.events.push({ t: 'cast', key, x, y });
        this.runEffects(a.effects, { a, level, x, y, dx, dy });
        return true;
    }
    runEffects(effects, ctx) {
        // Spell power × talent bonus for this ability (applies to every damage effect, whatever its amount source).
        const w = this.w, h = this.heroId, sp = this.stats.spellPower * (1 + talentAbilityMods(this.hero, ctx.a.key).damage);
        for (const e of effects) {
            const self = ctx.a.target === 'self';
            const cx = self ? w.x[h] : ctx.x, cy = self ? w.y[h] : ctx.y;
            switch (e.type) {
                case 'damage_area': {
                    const d = this.lv(e.amount, ctx) * sp;
                    this.forEnemiesIn(cx, cy, e.radius, j => this.damage(j, d, h, false, true));
                    break;
                }
                case 'stun_area': {
                    const d = this.lv(e.duration, ctx);
                    this.forEnemiesIn(cx, cy, e.radius, j => this.applyStun(j, d));
                    break;
                }
                case 'slow_area': {
                    const a = this.lv(e.amount, ctx), d = this.lv(e.duration, ctx);
                    this.forEnemiesIn(cx, cy, e.radius, j => this.applySlow(j, a, d));
                    break;
                }
                case 'dash':
                    this.dash = { dx: ctx.dx, dy: ctx.dy, left: this.lv(e.distance, ctx), dmg: this.lv(e.amount, ctx) * sp, width: e.width ?? 1, hit: new Set() };
                    this.heroMoveTo = null;
                    break;
                case 'blink': {
                    const half = this.c.map.size / 2 - 1, d = this.lv(e.distance, ctx);
                    w.x[h] = Math.max(-half, Math.min(half, w.x[h] + ctx.dx * d));
                    w.y[h] = Math.max(-half, Math.min(half, w.y[h] + ctx.dy * d));
                    this.heroMoveTo = null;
                    break;
                }
                case 'projectiles': {
                    const n = this.lv(e.count, ctx), spread = (e.spread ?? 0) * Math.PI / 180, base = Math.atan2(ctx.dy, ctx.dx), d = this.lv(e.amount, ctx) * sp;
                    for (let i = 0; i < n; i++) {
                        const ang = n > 1 ? base - spread / 2 + spread * i / (n - 1) : base;
                        this.missiles.push({ x: w.x[h], y: w.y[h], vx: Math.cos(ang) * e.speed, vy: Math.sin(ang) * e.speed, left: e.range, dmg: d, hitR: e.hitRadius ?? 0.5, pierce: !!e.pierce, explodeR: e.explodeRadius ?? 0, hit: new Set(), slow: e.slow ? this.lv(e.slow, ctx) : 0, slowT: e.slowDuration ?? 0 });
                    }
                    break;
                }
                case 'zone': {
                    const at = e.atCaster || e.followCaster || self, amount = this.lv(e.amount, ctx) * sp, tick = e.tick ?? 0.5;
                    // A whole number of pulses (duration / tick), so float drift never adds an extra one.
                    this.zones.push({ x: at ? w.x[h] : ctx.x, y: at ? w.y[h] : ctx.y, r: e.radius, pulses: Math.max(1, Math.round(this.lv(e.duration, ctx) / tick)), tick, next: 0,
                        dmg: e.perSecond ? amount * tick : amount, slow: this.lv(e.slow, ctx), slowT: e.slowDuration ?? tick, follow: !!e.followCaster, heal: this.lv(e.heal, ctx) * tick });
                    break;
                }
                case 'heal_self':
                    this.healHero(this.lv(e.amount, ctx));
                    break;
                case 'empower_attack':
                    this.empowerMult = this.lv(e.amount, ctx);
                    this.empowerT = this.lv(e.duration, ctx);
                    break;
                case 'stealth':
                    this.stealthT = this.lv(e.duration, ctx);
                    for (let j = 0; j < w.n; j++)
                        if (w.alive[j] && w.kind[j] === KIND.enemy && w.target[j] === h)
                            w.setTarget(j, -1);
                    break;
                case 'shield':
                    this.shield = this.lv(e.amount, ctx) * sp;
                    this.shieldT = this.lv(e.duration, ctx);
                    break;
                case 'invulnerable':
                    this.invulnT = this.lv(e.duration, ctx);
                    this.invulnBastion = !!e.bastion;
                    break;
                case 'mark': {
                    const t = this.nearest(h, e.range ?? 8, TEAM.enemies);
                    if (t >= 0) {
                        this.vuln[t] = this.lv(e.amount, ctx);
                        this.vulnT[t] = this.lv(e.duration, ctx);
                    }
                    break;
                }
                case 'curse': {
                    const a = this.lv(e.armor, ctx), d = this.lv(e.duration, ctx);
                    this.forEnemiesIn(cx, cy, e.radius, j => { this.armorDown[j] = a; this.armorDownT[j] = d; });
                    break;
                }
                case 'summon': {
                    const n = this.lv(e.count, ctx), life = this.lv(e.duration, ctx);
                    for (let i = 0; i < n; i++) {
                        const id = w.spawn(), ang = (i / n) * Math.PI * 2;
                        const unit = e.unit ?? 'skeleton', clone = unit === 'clone';
                        w.kind[id] = KIND.summon;
                        w.team[id] = TEAM.defenders;
                        w.type[id] = SUMMON_TYPES.indexOf(unit);
                        this.owner[id] = this.cur;
                        const sx = e.atPoint ? ctx.x : w.x[h], sy = e.atPoint ? ctx.y : w.y[h];
                        w.x[id] = sx + Math.cos(ang) * 1.5;
                        w.y[id] = sy + Math.sin(ang) * 1.5;
                        w.r[id] = clone ? w.r[h] : e.radius ?? 0.55;
                        w.speed[id] = clone ? w.speed[h] : e.speed ?? 4.5;
                        w.range[id] = clone ? w.range[h] : e.range ?? 1.5;
                        w.atkInt[id] = clone ? w.atkInt[h] : e.tick ?? 1.1;
                        w.projSpeed[id] = clone ? w.projSpeed[h] : (e.range ?? 1.5) > 3 ? 20 : 0;
                        w.maxHp[id] = w.hp[id] = clone ? w.maxHp[h] * (e.hpShare ?? 0.5) : this.lv(e.hp, ctx) * sp;
                        w.dmg[id] = clone ? w.dmg[h] * this.lv(e.dmgShare, ctx) : this.lv(e.dmg, ctx) * sp;
                        w.armor[id] = clone ? w.armor[h] : this.lv(e.armor, ctx) || 2;
                        this.summonLife[id] = life;
                    }
                    break;
                }
                case 'buff': {
                    const b = this.buff, d = this.lv(e.duration, ctx);
                    b.t = Math.max(b.t, d);
                    b.attackSpeed = this.lv(e.attackSpeed, ctx);
                    b.damage = this.lv(e.damageMult, ctx);
                    b.move = this.lv(e.move, ctx);
                    b.armor = this.lv(e.armor, ctx);
                    b.lifesteal = this.lv(e.lifesteal, ctx);
                    b.splash = this.lv(e.splash, ctx);
                    b.splashR = e.splashRadius ?? 0;
                    break;
                }
                case 'chain': { // lightning that jumps from enemy to enemy, losing 12% per jump
                    let t = this.nearest(h, e.range ?? 10, TEAM.enemies), d = this.lv(e.amount, ctx) * sp;
                    const hitSet = new Set(), n = this.lv(e.count, ctx);
                    for (let k = 0; k < n && t >= 0; k++) {
                        hitSet.add(t);
                        const tx = w.x[t], ty = w.y[t];
                        this.events.push({ t: 'chain', from: k === 0 ? h : -1, x: tx, y: ty });
                        this.damage(t, d, h, false, true);
                        d *= 0.88;
                        let best = -1, bd = e.radius ?? 6;
                        this.forEnemiesIn(tx, ty, e.radius ?? 6, j => { if (hitSet.has(j))
                            return; const dd = Math.hypot(w.x[j] - tx, w.y[j] - ty); if (dd < bd) {
                            bd = dd;
                            best = j;
                        } });
                        t = best;
                    }
                    break;
                }
                case 'heal_bastion': {
                    const b = this.bastionId;
                    w.hp[b] = Math.min(w.maxHp[b], w.hp[b] + this.lv(e.amount, ctx));
                    break;
                }
                case 'delayed':
                    this.delayed.push({ t: e.delay, effects: e.effects, ctx: { ...ctx, a: { ...ctx.a, target: 'cluster' } } });
                    break;
            }
        }
    }
    healHero(v) { const w = this.w, h = this.heroId; w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + v); }
    dashStep() {
        const w = this.w, h = this.heroId, d = this.dash, half = this.c.map.size / 2 - 1;
        const s = Math.min(d.left, DASH_SPEED * this.dt);
        w.x[h] = Math.max(-half, Math.min(half, w.x[h] + d.dx * s));
        w.y[h] = Math.max(-half, Math.min(half, w.y[h] + d.dy * s));
        d.left -= s;
        if (d.dmg > 0)
            this.forEnemiesIn(w.x[h], w.y[h], d.width, j => { if (!d.hit.has(j)) {
                d.hit.add(j);
                this.damage(j, d.dmg, h, false, true);
            } });
        if (d.left <= 1e-6)
            this.dash = null;
    }
    updateSkills() {
        const w = this.w, h = this.heroId;
        const keepM = [];
        for (const m of this.missiles) {
            const sx = m.vx * this.dt, sy = m.vy * this.dt;
            m.x += sx;
            m.y += sy;
            m.left -= Math.hypot(sx, sy);
            let done = m.left <= 0, hitAny = false;
            this.forEnemiesIn(m.x, m.y, m.hitR, j => {
                if (done || m.hit.has(j))
                    return;
                m.hit.add(j);
                hitAny = true;
                if (!m.explodeR) {
                    this.damage(j, m.dmg, h, false, true);
                    if (m.slow && w.alive[j])
                        this.applySlow(j, m.slow, m.slowT);
                    if (!m.pierce)
                        done = true;
                }
            });
            if (m.explodeR && (hitAny || done)) {
                const d = m.dmg;
                this.forEnemiesIn(m.x, m.y, m.explodeR, j => this.damage(j, d, h, false, true));
                done = true;
            }
            if (!done)
                keepM.push(m);
        }
        this.missiles = keepM;
        for (const z of this.zones) {
            if (z.follow) {
                z.x = w.x[h];
                z.y = w.y[h];
            }
            z.next -= this.dt;
            if (z.next <= 0 && z.pulses > 0) {
                z.next += z.tick;
                z.pulses--;
                this.forEnemiesIn(z.x, z.y, z.r, j => { if (z.dmg)
                    this.damage(j, z.dmg, h, false, true); if (z.slow)
                    this.applySlow(j, z.slow, z.slowT); });
                if (z.heal && w.alive[h] && Math.hypot(w.x[h] - z.x, w.y[h] - z.y) <= z.r)
                    this.healHero(z.heal);
            }
        }
        this.zones = this.zones.filter(z => z.pulses > 0);
        for (const d of this.delayed)
            d.t -= this.dt;
        const due = this.delayed.filter(d => d.t <= 0);
        this.delayed = this.delayed.filter(d => d.t > 0);
        for (const d of due)
            this.runEffects(d.effects, d.ctx);
    }
    // ---------- enemy abilities (spec 02 §2–3) ----------
    enemyDef(id) { return this.c.enemies[this.enemyTypes[this.w.type[id]]]; }
    abilityScale() { let m = 1; for (const s of this.c.combat.enemyAbilityScale)
        if (this.wave >= s.fromWave)
            m = s.mult; return m * (this.chapter.dmgMult ?? 1); }
    eliteAuras() {
        const w = this.w, c = this.c.combat;
        this.auraSpd.fill(0, 0, w.n);
        this.auraArm.fill(0, 0, w.n);
        for (let i = 0; i < w.n; i++) {
            const e = this.ext[i];
            if (!w.alive[i] || w.kind[i] !== KIND.enemy || !e || e.aura < 0)
                continue;
            const a = c.eliteAuras[e.aura];
            this.grid.query(w.x[i], w.y[i], c.eliteAuraRadius + 3, j => {
                if (!w.alive[j] || w.kind[j] !== KIND.enemy || w.dist(i, j) > c.eliteAuraRadius)
                    return;
                if (a.speed)
                    this.auraSpd[j] = Math.max(this.auraSpd[j], a.speed);
                if (a.armor)
                    this.auraArm[j] = Math.max(this.auraArm[j], a.armor);
                if (a.regen)
                    w.hp[j] = Math.min(w.maxHp[j], w.hp[j] + w.maxHp[j] * a.regen * this.dt);
            });
        }
    }
    defendersIn(x, y, r, fn) {
        const w = this.w;
        this.grid.query(x, y, r + 6, j => { if (w.alive[j] && w.team[j] === TEAM.defenders && Math.hypot(w.x[j] - x, w.y[j] - y) - w.r[j] <= r)
            fn(j); });
    }
    explode(id, a, killed) {
        const w = this.w, dmg = a.damage * E.dmgMult(Math.max(1, this.wave), this.c.economy) * this.abilityScale();
        this.events.push({ t: 'enemyAbility', id, ability: 'explode', x: w.x[id], y: w.y[id], r: a.radius });
        this.defendersIn(w.x[id], w.y[id], a.radius, j => {
            if (w.kind[j] === KIND.bastion)
                this.damage(j, dmg, id);
            else if (w.kind[j] === KIND.hero && killed)
                this.damage(j, dmg * a.onDeathHeroShare, id);
        });
    }
    enemyAbilities(id, list) {
        const w = this.w, h = this.heroId, e = this.ext[id], scale = this.abilityScale(), x = w.x[id], y = w.y[id];
        const heroIn = (r) => w.alive[h] && w.gap(id, h) <= r;
        if (e.hard > 0 && (e.hard -= this.dt) <= 0) {
            w.armor[id] -= e.hardArmor;
            e.hardArmor = 0;
        } // shield wall ends
        list.forEach((a, k) => {
            if ('every' in a) {
                e.t[k] -= this.dt;
                if (e.t[k] > 0)
                    return;
            }
            const fire = (r) => { if ('every' in a)
                e.t[k] = a.every; this.events.push({ t: 'enemyAbility', id, ability: a.type, x, y, r }); };
            switch (a.type) {
                case 'heal_allies': {
                    let any = false;
                    this.grid.query(x, y, a.radius + 3, j => { if (w.alive[j] && w.kind[j] === KIND.enemy && w.dist(id, j) <= a.radius && w.hp[j] < w.maxHp[j]) {
                        w.hp[j] = Math.min(w.maxHp[j], w.hp[j] + w.maxHp[j] * a.share * scale);
                        any = true;
                    } });
                    if (any)
                        fire(a.radius);
                    break;
                }
                case 'fireball': {
                    const t = heroIn(a.range) ? h : w.gap(id, this.bastionId) <= a.range ? this.bastionId : -1;
                    if (t < 0)
                        break;
                    const tx = w.x[t], ty = w.y[t], d = a.damage * E.dmgMult(Math.max(1, this.wave), this.c.economy) * scale;
                    fire(a.radius);
                    this.defendersIn(tx, ty, a.radius, j => this.damage(j, d, id));
                    break;
                }
                case 'explode':
                    if (w.gap(id, this.bastionId) <= a.radius) {
                        this.explode(id, a, false);
                        w.remove(id);
                    }
                    break;
                case 'stomp':
                    if (!heroIn(a.radius))
                        break;
                    fire(a.radius);
                    this.damage(h, w.dmg[id] * a.damageMult, id);
                    if (w.alive[h])
                        w.stun[h] = Math.max(w.stun[h], a.stun);
                    break;
                case 'summon':
                    fire(3);
                    for (let i = 0; i < a.count; i++)
                        this.spawnBeside(a.unit, x, y, w.gate[id], w.wp[id], false);
                    break;
                case 'spit':
                    if (!heroIn(a.range))
                        break;
                    fire(1);
                    w.slow[h] = Math.max(w.slowT[h] > 0 ? w.slow[h] : 0, a.slow);
                    w.slowT[h] = Math.max(w.slowT[h], a.duration);
                    this.heroDots.push({ dps: a.dps * E.dmgMult(Math.max(1, this.wave), this.c.economy) * scale, t: a.duration });
                    break;
                case 'fire_ring':
                    if (!heroIn(a.radius) && w.gap(id, this.bastionId) > a.radius)
                        break;
                    fire(a.radius);
                    {
                        const d = w.dmg[id] * a.damageMult;
                        this.defendersIn(x, y, a.radius, j => this.damage(j, d, id));
                    }
                    break;
                case 'summon_at_hp':
                    if (e.fired[k] || w.hp[id] > w.maxHp[id] * a.hp)
                        break;
                    e.fired[k] = true;
                    fire(4);
                    for (let i = 0; i < a.count; i++)
                        this.spawnBeside(a.unit, x, y, w.gate[id], w.wp[id], !!a.elite);
                    break;
                case 'enrage':
                    if (e.fired[k] || w.hp[id] > w.maxHp[id] * a.hp)
                        break;
                    e.fired[k] = true;
                    w.atkInt[id] /= 1 + a.attackSpeed;
                    fire(2);
                    break;
                case 'leap': { // pounce on the hero from a distance and bite
                    if (!w.alive[h] || this.stealthT > 0)
                        break;
                    const gap = w.gap(id, h);
                    if (gap > a.range || gap < a.minRange)
                        break;
                    const dx = x - w.x[h], dy = y - w.y[h], l = Math.hypot(dx, dy) || 1, d = w.r[id] + w.r[h] + 0.3;
                    w.x[id] = w.x[h] + dx / l * d;
                    w.y[id] = w.y[h] + dy / l * d;
                    fire(1.5);
                    w.setTarget(id, h);
                    this.damage(h, w.dmg[id] * a.damageMult, id);
                    break;
                }
                case 'harden': // shield wall: brief armor boost while fighting
                    if (e.hard > 0 || w.validTarget(id) < 0)
                        break;
                    e.hard = a.duration;
                    e.hardArmor = a.armor;
                    w.armor[id] += a.armor;
                    fire(1.5);
                    break;
            }
        });
    }
    /** Summoned allies (clones, skeletons): fight enemies near them, otherwise follow the hero; expire. */
    summonUpdate(id) {
        const w = this.w, h = this.heroId;
        this.summonLife[id] -= this.dt;
        if (this.summonLife[id] <= 0) {
            w.remove(id);
            return;
        }
        w.atkCd[id] -= this.dt;
        if (w.stun[id] > 0) {
            w.stun[id] -= this.dt;
            return;
        }
        let t = w.validTarget(id);
        if (t < 0 || w.gap(id, t) > 9) {
            t = this.nearest(id, 8, TEAM.enemies);
            w.setTarget(id, t);
        }
        if (t >= 0) {
            if (w.gap(id, t) <= w.range[id]) {
                if (w.atkCd[id] <= 0)
                    this.attack(id, t);
            }
            else
                this.moveToward(id, w.x[t], w.y[t], w.speed[id]);
        }
        else if (w.alive[h] && w.dist(id, h) > 4)
            this.moveToward(id, w.x[h], w.y[h], w.speed[id]);
    }
    /** The enemy currently under the Assassin's mark, or -1 (for rendering). */
    /** Current max mana (for the HUD). */
    maxMana() { return this.stats.maxMana; }
    markedEnemy() { for (let i = 0; i < this.w.n; i++)
        if (this.w.alive[i] && this.w.kind[i] === KIND.enemy && this.vulnT[i] > 0)
            return i; return -1; }
    summonCount() { let k = 0; for (let i = 0; i < this.w.n; i++)
        if (this.w.alive[i] && this.w.kind[i] === KIND.summon)
            k++; return k; }
    // ---------- shops and inventory (GDD §7, spec 02 §4–5) ----------
    /** The shop the hero stands at, or null. Shops open within their radius (4 m); the Bastion within map.bastion.shopRadius of its wall. */
    nearShop() {
        const w = this.w, h = this.heroId;
        if (!w.alive[h])
            return null;
        for (const s of this.c.map.shops)
            if (Math.hypot(w.x[h] - s.x, w.y[h] - s.y) <= s.radius)
                return s.id;
        if (w.gap(h, this.bastionId) <= this.c.map.bastion.shopRadius)
            return 'bastion';
        return null;
    }
    atShop(id) { return this.nearShop() === id; }
    item(id) { return this.c.items.find(i => i.id === id); }
    itemPrice(it) { return it.recipe ? it.recipe.cost : it.price; }
    pay(what, cost) {
        if (this.gold < cost) {
            this.events.push({ t: 'buyFailed', what, reason: 'gold' });
            return false;
        }
        this.gold -= cost;
        this.events.push({ t: 'bought', what, cost });
        return true;
    }
    failBuy(what, reason) { this.events.push({ t: 'buyFailed', what, reason }); return false; }
    buy(id) {
        const it = this.item(id), h = this.hero;
        if (!it || (it.chapter ?? 1) > this.chapter.id)
            return this.failBuy(id, 'unknown');
        if (!this.atShop(it.shop))
            return this.failBuy(id, 'tooFar');
        if (it.levels && this.owned(id)) { // buying an owned upgradable item again upgrades it
            const lv = h.itemLevels[id] ?? 1;
            if (lv >= it.levels.max)
                return this.failBuy(id, 'maxed');
            if (!this.pay(id + '+', it.levels.upgradeCost[lv - 1]))
                return false;
            h.itemLevels[id] = lv + 1;
            this.events.push({ t: 'upgraded', item: id, level: lv + 1 });
            this.syncHero(false);
            return true;
        }
        if (it.unique && this.owned(id))
            return this.failBuy(id, 'unique');
        if (it.consumable && h.items.includes(id)) {
            if ((h.stacks[id] ?? 0) >= (it.stack ?? 1))
                return this.failBuy(id, 'stack');
            if (!this.pay(id, it.price))
                return false;
            h.stacks[id]++;
            return true;
        }
        // A recipe item can be bought outright: owned parts of its tree are used up, the missing ones are paid for
        // in the same purchase (same total as buying them one by one).
        const plan = it.recipe ? this.recipePlan(it) : { cost: this.itemPrice(it), use: [] };
        const freed = plan.use.filter(x => h.items.includes(x)).length;
        const toBackpack = !it.recipe && !it.consumable && h.items.length >= ITEM_SLOTS && h.backpack.length < PACK_SLOTS;
        if (h.items.length - freed >= ITEM_SLOTS && !toBackpack)
            return this.failBuy(id, 'slots');
        if (!this.pay(id, plan.cost))
            return false;
        for (const x of plan.use) {
            const i = h.items.indexOf(x);
            if (i >= 0)
                h.items.splice(i, 1);
            else
                h.backpack.splice(h.backpack.indexOf(x), 1);
            if (!this.owned(x))
                delete h.itemLevels[x];
        }
        (toBackpack ? h.backpack : h.items).push(id);
        if (it.consumable)
            h.stacks[id] = 1;
        this.syncHero(false);
        return true;
    }
    /** Sells for 50% of the price (a recipe item: 50% of recipe + components), only at a shop. */
    sell(slot) {
        const h = this.hero, id = h.items[slot], it = id ? this.item(id) : undefined;
        if (!it)
            return false;
        if (!this.nearShop() || this.nearShop() === 'bastion')
            return this.failBuy(id, 'tooFar');
        const value = (x) => x.recipe ? x.recipe.cost + x.recipe.components.reduce((a, c) => a + value(this.item(c)), 0) : x.price;
        const gold = Math.floor(value(it) * (it.consumable ? h.stacks[id] : 1) * 0.5);
        h.items.splice(slot, 1);
        delete h.stacks[id];
        this.gold += gold;
        this.events.push({ t: 'sold', item: id, gold });
        this.syncHero(false);
        return true;
    }
    /** Price of a recipe item bought now: its recipe cost plus every missing part of its tree; owned parts are used up. */
    recipePlan(it) {
        const pool = [...this.hero.items, ...this.hero.backpack], use = [];
        const part = (cid) => {
            const i = pool.indexOf(cid);
            if (i >= 0) {
                pool.splice(i, 1);
                use.push(cid);
                return 0;
            }
            const c = this.item(cid);
            return c.recipe ? c.recipe.cost + c.recipe.components.reduce((a, x) => a + part(x), 0) : c.price;
        };
        const cost = it.recipe ? it.recipe.cost + it.recipe.components.reduce((a, x) => a + part(x), 0) : this.itemPrice(it);
        return { cost, use };
    }
    owned(id) { return this.hero.items.includes(id) || this.hero.backpack.includes(id); }
    hasComponents(list) {
        const pool = [...this.hero.items, ...this.hero.backpack];
        return list.every(x => { const i = pool.indexOf(x); if (i < 0)
            return false; pool.splice(i, 1); return true; });
    }
    toBackpack(slot) {
        const h = this.hero, id = h.items[slot];
        if (!id || h.backpack.length >= PACK_SLOTS)
            return false;
        h.items.splice(slot, 1);
        h.backpack.push(id);
        this.syncHero(false);
        return true;
    }
    fromBackpack(slot) {
        const h = this.hero, id = h.backpack[slot];
        if (!id || h.items.length >= ITEM_SLOTS)
            return false;
        h.backpack.splice(slot, 1);
        h.items.push(id);
        this.syncHero(false);
        return true;
    }
    /** Active item use: the item's effects run through the ability effect library. */
    activate(id) {
        const it = this.item(id), act = it.active, w = this.w, h = this.heroId;
        if (!w.alive[h] || w.stun[h] > 0 || this.dash)
            return false;
        if ((this.itemCds[id] ?? 0) > 0) {
            this.events.push({ t: 'castFailed', key: 'Q', reason: 'cooldown' });
            return false;
        }
        this.itemCds[id] = act.cooldown;
        const a = { key: 'Q', id, kind: 'active', maxLevel: 1, cooldown: [act.cooldown], damage: act.damage, target: act.target, effects: act.effects };
        const t = act.target === 'cluster' ? (this.bestCluster(12) ?? { x: w.x[h], y: w.y[h] }) : { x: w.x[h], y: w.y[h] };
        let dx = this.facing.x, dy = this.facing.y;
        if (act.target === 'direction') {
            const e = this.nearest(h, 12, TEAM.enemies);
            if (e >= 0) {
                const l = Math.hypot(w.x[e] - w.x[h], w.y[e] - w.y[h]) || 1;
                dx = (w.x[e] - w.x[h]) / l;
                dy = (w.y[e] - w.y[h]) / l;
            }
        }
        this.events.push({ t: 'used', item: id });
        this.runEffects(act.effects, { a: { ...a, key: 'ITEM' }, level: 1, x: t.x, y: t.y, dx, dy });
        if (it.consumable) { // e.g. the fire bomb: active effect, then one charge is used up
            const h = this.hero, slot = h.items.indexOf(id);
            if (--h.stacks[id] <= 0 && slot >= 0) {
                h.items.splice(slot, 1);
                delete h.stacks[id];
            }
        }
        return true;
    }
    use(slot) {
        const h = this.hero, id = h.items[slot], it = id ? this.item(id) : undefined, w = this.w;
        if (it?.active)
            return this.activate(id);
        if (!it?.consumable || !w.alive[this.heroId])
            return false;
        const u = it.use;
        if (u.healOverTime || u.manaOverTime)
            this.hots.push({ hp: (u.healOverTime ?? 0) / u.duration, mana: (u.manaOverTime ?? 0) / u.duration, t: u.duration });
        if (u.buff)
            this.furyT = u.duration;
        if (--h.stacks[id] <= 0) {
            h.items.splice(slot, 1);
            delete h.stacks[id];
        }
        this.events.push({ t: 'used', item: id });
        return true;
    }
    furyBuff() { return this.item('scroll_fury').use.buff; }
    tomePrice() { return E.tomePrice(this.hero.level, this.c.economy); }
    buyTome() {
        if (!this.atShop('xp_altar'))
            return this.failBuy('tome', 'tooFar');
        if (this.tomesThisWave >= this.c.economy.shops.tome.maxPerWave)
            return this.failBuy('tome', 'tomeLimit');
        if (this.hero.level >= this.c.stats.maxLevel)
            return this.failBuy('tome', 'maxed');
        const xp = E.tomeXp(this.hero.level, this.c.economy);
        if (!this.pay('tome', this.tomePrice()))
            return false;
        this.tomesThisWave++;
        const before = this.hero.level;
        if (addXp(this.hero, xp, this.c)) {
            this.syncHero(false);
            for (let l = before + 1; l <= this.hero.level; l++)
                this.events.push({ t: 'levelUp', level: l });
        }
        return true;
    }
    /** Great books of later chapters: fixed price that grows per purchase of the same book. */
    books() { return this.c.economy.shops.books.filter(b => b.chapter <= this.chapter.id); }
    bookPrice(id) { const b = this.c.economy.shops.books.find(x => x.id === id); return b ? Math.round(b.price * b.growth ** (this.hero.books?.[id] ?? 0)) : 0; }
    buyBook(id) {
        const b = this.books().find(x => x.id === id), h = this.hero;
        if (!b)
            return this.failBuy(id, 'unknown');
        if (!this.atShop(b.levels ? 'xp_altar' : 'training'))
            return this.failBuy(id, 'tooFar');
        if (b.levels && h.level >= this.c.stats.maxLevel)
            return this.failBuy(id, 'maxed');
        if (!this.pay(id, this.bookPrice(id)))
            return false;
        h.books = { ...h.books, [id]: (h.books?.[id] ?? 0) + 1 };
        if (b.stats) {
            const bs = { ...h.bookStats };
            for (const [k, v] of Object.entries(b.stats))
                bs[k] = (bs[k] ?? 0) + v;
            h.bookStats = bs;
            this.syncHero(false);
        }
        if (b.levels) {
            let xp = 0;
            for (let k = 0; k < b.levels; k++)
                xp += E.xpToNext(Math.min(this.c.stats.maxLevel, h.level + k), this.c.economy);
            const before = h.level;
            if (addXp(h, xp, this.c)) {
                this.syncHero(false);
                for (let l = before + 1; l <= h.level; l++)
                    this.events.push({ t: 'levelUp', level: l });
            }
        }
        return true;
    }
    statPrice(stat, amount = this.c.economy.shops.stat.amount) {
        return amount === this.c.economy.shops.stat.amount ? E.statPrice(this.hero.statBuys[stat], this.c.economy) : E.statTomePrice(this.hero.statBuys[stat], amount, this.c.economy);
    }
    buyStat(stat, amount = this.c.economy.shops.stat.amount) {
        const st = this.c.economy.shops.stat;
        if (amount !== st.amount && !st.tomes.some(t => t.amount === amount))
            return this.failBuy('stat_' + stat, 'unknown');
        if (!this.atShop('training'))
            return this.failBuy('stat_' + stat, 'tooFar');
        if (!this.pay('stat_' + stat, this.statPrice(stat, amount)))
            return false;
        this.hero.statBuys[stat] += amount / st.amount;
        this.syncHero(false);
        return true;
    }
    bastionPrice(u) {
        return u === 'repair' ? E.repairPrice(Math.max(1, this.wave), this.c.economy) : E.bastionUpgradePrice(this.bastionLevels[u], this.c.economy);
    }
    upgradeBastion(u) {
        const what = 'bastion_' + u, w = this.w, b = this.bastionId, cb = this.c.bastion;
        if (!this.atShop('bastion'))
            return this.failBuy(what, 'tooFar');
        const price = this.bastionPrice(u);
        if (price == null)
            return this.failBuy(what, 'maxed');
        if (u === 'repair' && w.hp[b] >= w.maxHp[b])
            return this.failBuy(what, 'full');
        if (!this.pay(what, price))
            return false;
        if (u === 'repair') {
            w.hp[b] = Math.min(w.maxHp[b], w.hp[b] + w.maxHp[b] * this.c.economy.shops.bastion.repairShare);
            return true;
        }
        this.bastionLevels[u]++;
        if (u === 'hp') {
            const add = cb.hp * cb.upgrades.hp;
            w.maxHp[b] += add;
            w.hp[b] += add;
        }
        if (u === 'armor')
            w.armor[b] = cb.armor + this.bastionLevels.armor * cb.upgrades.armor;
        if (u === 'dps')
            w.dmg[b] = cb.dps * (1 + this.bastionLevels.dps * cb.upgrades.dps) * this.c.map.bastion.attackInterval;
        return true;
    }
    checkEnd() {
        if (this.state !== 'playing')
            return;
        if (!this.endless && this.wave >= this.lastWave && !this.queue.length && this.enemyCountAlive() === 0) {
            this.state = 'won';
            this.events.push({ t: 'gameOver', won: true, wave: this.wave });
        }
    }
}
