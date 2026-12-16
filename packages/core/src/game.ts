// Deterministic game simulation (spec 04 §4). Fixed tick, seeded RNG, driven only by commands.
// Stage 1 scope: map and roads, waves, enemies, Bastion, hero with auto-attack, damage/armor/crit,
// deaths, gold and XP, respawn, win/loss. Abilities, items and shops come in stage 2.
import { content as defaultContent, type Content, type EnemyDef } from '@lb/content';
import * as E from '@lb/economy';
import { addXp, heroStats, newHero, type HeroState, type Stats } from './progression';
import { FLAG, Grid, KIND, TEAM, World, makeRng, type Rng } from './world';

export type Command =
  | { t: 'move'; dx: number; dy: number } // joystick / WASD vector; (0, 0) stops
  | { t: 'moveTo'; x: number; y: number } // click or tap on the ground
  | { t: 'attack'; target: number } // click or tap on an enemy
  | { t: 'callWave' };

export type GameEvent =
  | { t: 'waveStarted'; wave: number; gates: string[]; boss?: string }
  | { t: 'attack'; source: number; target: number; ranged: boolean }
  | { t: 'damage'; target: number; amount: number; crit: boolean; source: number }
  | { t: 'death'; id: number; kind: number; type: string; x: number; y: number }
  | { t: 'gold'; amount: number; reason: 'kill' | 'boss' | 'wave' | 'interest' | 'earlyCall'; x?: number; y?: number }
  | { t: 'levelUp'; level: number }
  | { t: 'heroDied'; respawnIn: number }
  | { t: 'heroRespawned' }
  | { t: 'gameOver'; won: boolean; wave: number };

interface Projectile { x: number; y: number; target: number; gen: number; dmg: number; speed: number; source: number; crit: boolean; bounces: number; share: number; hit: number[] }
interface Spawn { at: number; type: number; gate: number; elite: boolean }

export class Game {
  readonly c: Content;
  readonly dt: number;
  readonly w = new World();
  private grid: Grid;
  private rng: Rng;
  private projectiles: Projectile[] = [];
  private queue: Spawn[] = [];
  private cmds: Command[] = [];
  events: GameEvent[] = [];

  tick = 0;
  state: 'playing' | 'won' | 'lost' = 'playing';
  wave = 0;
  nextWaveIn: number;
  gold: number;
  kills = 0;

  readonly enemyTypes: string[];
  readonly hero: HeroState;
  readonly heroId: number;
  readonly bastionId: number;
  private stats!: Stats;
  private heroMove = { dx: 0, dy: 0 };
  private heroMoveTo: { x: number; y: number } | null = null;
  private focus = -1; private focusGen = 0;
  respawnIn = 0;
  private roads: [number, number][][];

  constructor(readonly seed: number, heroClass: string, c: Content = defaultContent) {
    this.c = c;
    this.dt = 1 / c.combat.tickRate;
    this.rng = makeRng(seed);
    this.grid = new Grid(c.map.size, c.combat.gridCell);
    this.enemyTypes = Object.keys(c.enemies);
    this.roads = c.map.gates.map(g => g.road as [number, number][]);
    this.nextWaveIn = c.combat.firstWaveDelay;
    this.gold = c.waves.startGold;

    const w = this.w, m = c.map;
    const b = this.bastionId = w.spawn();
    w.kind[b] = KIND.bastion; w.team[b] = TEAM.defenders;
    w.x[b] = m.bastion.x; w.y[b] = m.bastion.y; w.r[b] = m.bastion.radius;
    w.maxHp[b] = w.hp[b] = c.bastion.hp; w.armor[b] = c.bastion.armor;
    w.atkInt[b] = m.bastion.attackInterval; w.dmg[b] = c.bastion.dps * m.bastion.attackInterval;
    w.range[b] = m.bastion.attackRange; w.speed[b] = 0;

    const def = c.heroes[heroClass];
    if (!def) throw new Error(`unknown hero ${heroClass}`);
    this.hero = newHero(def, c);
    const h = this.heroId = w.spawn();
    w.kind[h] = KIND.hero; w.team[h] = TEAM.defenders; w.r[h] = c.combat.heroRadius;
    w.x[h] = m.heroSpawn.x; w.y[h] = m.heroSpawn.y;
    w.projSpeed[h] = def.range > 3 ? c.combat.heroProjectileSpeed : 0;
    this.syncHero(true);
  }

  push(cmd: Command) { this.cmds.push(cmd); }

  /** Advances the simulation by one fixed tick. */
  step() {
    if (this.state !== 'playing') return;
    this.tick++;
    this.applyCommands();
    this.waves();
    this.grid.rebuild(this.w);
    this.heroUpdate();
    for (let i = 0; i < this.w.n; i++) {
      if (!this.w.alive[i]) continue;
      if (this.w.kind[i] === KIND.enemy) this.enemyUpdate(i);
      else if (this.w.kind[i] === KIND.bastion) this.bastionUpdate(i);
    }
    this.separate();
    this.updateProjectiles();
    this.checkEnd();
  }
  /** Runs n ticks; returns and clears the events produced. */
  run(n: number): GameEvent[] { for (let i = 0; i < n && this.state === 'playing'; i++) this.step(); const e = this.events; this.events = []; return e; }

  enemyCountAlive() { let k = 0; for (let i = 0; i < this.w.n; i++) if (this.w.alive[i] && this.w.kind[i] === KIND.enemy) k++; return k; }

  /** FNV-1a over positions, health and economy: equal for equal seed + commands (spec 04 §7). */
  stateHash(): string {
    let h = 0x811c9dc5;
    const mix = (v: number) => { h ^= v & 0xffff; h = Math.imul(h, 0x01000193); h ^= v >>> 16; h = Math.imul(h, 0x01000193); };
    const f = new Float32Array(1), u = new Uint32Array(f.buffer);
    const put = (x: number) => { f[0] = x; mix(u[0]); };
    for (let i = 0; i < this.w.n; i++) if (this.w.alive[i]) { mix(i); put(this.w.x[i]); put(this.w.y[i]); put(this.w.hp[i]); }
    put(this.gold); mix(this.wave); mix(this.tick); mix(this.hero.level);
    return (h >>> 0).toString(16);
  }

  // ---------- commands ----------
  private applyCommands() {
    for (const c of this.cmds) {
      if (c.t === 'move') { this.heroMove = { dx: c.dx, dy: c.dy }; if (c.dx || c.dy) { this.heroMoveTo = null; this.focus = -1; } }
      else if (c.t === 'moveTo') { this.heroMoveTo = { x: c.x, y: c.y }; this.focus = -1; }
      else if (c.t === 'attack') { if (this.w.alive[c.target] && this.w.team[c.target] === TEAM.enemies) { this.focus = c.target; this.focusGen = this.w.gen[c.target]; this.heroMoveTo = null; } }
      else if (c.t === 'callWave' && this.wave < this.c.economy.waveCount) {
        const bonus = E.earlyCallBonus(this.nextWaveIn, this.c.economy);
        if (bonus) { this.gold += bonus; this.events.push({ t: 'gold', amount: bonus, reason: 'earlyCall' }); }
        this.nextWaveIn = 0;
      }
    }
    this.cmds.length = 0;
  }

  // ---------- waves (GDD §6) ----------
  private waves() {
    const c = this.c;
    if (this.wave < c.economy.waveCount) {
      this.nextWaveIn -= this.dt;
      if (this.nextWaveIn <= 0) this.startWave();
    }
    if (!this.queue.length) return;
    for (const s of this.queue) s.at -= this.dt;
    let alive = this.enemyCountAlive();
    while (this.queue.length && this.queue[0].at <= 0 && alive < c.combat.maxEnemiesOnMap) { this.spawnEnemy(this.queue.shift()!); alive++; }
  }
  private startWave() {
    const c = this.c, ec = c.economy;
    if (this.wave > 0) { // reward for the finished wave: interest on savings, then the wave bonus
      const i = E.interest(this.gold, this.wave, ec), b = E.waveBonus(this.wave, ec);
      this.gold += i + b;
      if (i) this.events.push({ t: 'gold', amount: i, reason: 'interest' });
      this.events.push({ t: 'gold', amount: b, reason: 'wave' });
    }
    const w = ++this.wave;
    this.nextWaveIn = w < ec.waveCount ? ec.waveInterval : Infinity;
    const dirs = [...c.waves.directions].reverse().find(d => w >= d.fromWave)!;
    const open = c.map.gateOrder.slice(0, dirs.count).map(id => c.map.gates.findIndex(g => g.id === id));
    const pool = this.enemyTypes.map((id, i) => ({ i, d: c.enemies[id] })).filter(e => !e.d.boss && e.d.fromWave <= w);
    const total = pool.reduce((a, e) => a + e.d.weight, 0);
    const elite = E.isElite(w, ec), perGate = new Map<number, number>();
    const pushSpawn = (type: number) => {
      const gate = open[Math.floor(this.rng() * open.length)];
      const k = perGate.get(gate) ?? 0; perGate.set(gate, k + 1);
      this.queue.push({ at: k * c.combat.spawnStagger, type, gate, elite });
    };
    for (let k = 0, n = E.enemyCount(w, ec); k < n; k++) {
      let r = this.rng() * total, pick = pool[0];
      for (const e of pool) { r -= e.d.weight; if (r <= 0) { pick = e; break; } }
      pushSpawn(pick.i);
    }
    const bossType = this.enemyTypes.findIndex(id => c.enemies[id].boss === w);
    if (bossType >= 0) pushSpawn(bossType);
    this.queue.sort((a, b) => a.at - b.at);
    this.events.push({ t: 'waveStarted', wave: w, gates: open.map(g => c.map.gates[g].id), boss: bossType >= 0 ? this.enemyTypes[bossType] : undefined });
  }
  private spawnEnemy(s: Spawn) {
    const c = this.c, ec = c.economy, w = this.w, wave = this.wave;
    const d: EnemyDef = c.enemies[this.enemyTypes[s.type]];
    const id = w.spawn(), road = this.roads[s.gate];
    const boss = (c.waves.bosses as Record<string, { hp: number; xp: number }>)[String(d.boss)];
    w.kind[id] = KIND.enemy; w.team[id] = TEAM.enemies; w.type[id] = s.type; w.gate[id] = s.gate; w.wp[id] = 1;
    w.x[id] = road[0][0] + (this.rng() - 0.5) * 2; w.y[id] = road[0][1] + (this.rng() - 0.5) * 2;
    w.r[id] = d.radius; w.speed[id] = d.speed; w.range[id] = d.range; w.atkInt[id] = d.attackInterval; w.projSpeed[id] = d.projectileSpeed ?? 0;
    const eliteHp = s.elite ? ec.enemies.eliteHpMult : 1, eliteDmg = s.elite ? ec.enemies.eliteDmgMult : 1;
    w.maxHp[id] = w.hp[id] = boss ? boss.hp : c.waves.enemyBase.hp * d.hpMult * E.hpMult(wave, ec) * eliteHp;
    w.dmg[id] = c.waves.enemyBase.damage * d.dmgMult * E.dmgMult(wave, ec) * eliteDmg;
    w.armor[id] = d.armor + E.armorBonus(wave, ec);
    w.flags[id] = (s.elite ? FLAG.elite : 0) | (boss ? FLAG.boss : 0) | (d.buildingsOnly ? FLAG.buildingsOnly : 0);
    w.gold[id] = boss ? E.bossGold(d.boss!, ec) : E.killGold(wave, d.rewardMult, s.elite, ec);
    w.xp[id] = boss ? boss.xp : E.killXp(wave, s.elite, ec);
  }

  // ---------- units ----------
  private moveToward(id: number, tx: number, ty: number, speed: number): number {
    const w = this.w, dx = tx - w.x[id], dy = ty - w.y[id], d = Math.hypot(dx, dy);
    if (d < 1e-6) return 0;
    const s = Math.min(d, speed * this.dt);
    w.x[id] += dx / d * s; w.y[id] += dy / d * s;
    return d;
  }
  private nearest(id: number, radius: number, team: number, pred?: (j: number) => boolean): number {
    const w = this.w; let best = -1, bd = Infinity;
    this.grid.query(w.x[id], w.y[id], radius + 3, j => {
      if (!w.alive[j] || w.team[j] !== team || (pred && !pred(j))) return;
      const g = w.gap(id, j);
      if (g <= radius && g < bd) { bd = g; best = j; }
    });
    return best;
  }
  private attack(id: number, t: number) {
    const w = this.w;
    w.atkCd[id] = w.atkInt[id];
    let dmg = w.dmg[id], crit = false, bounces = 0, share = 0;
    if (id === this.heroId) {
      if (this.rng() < this.stats.crit) { dmg *= this.stats.critMult; crit = true; }
      bounces = this.stats.ricochetBounces; share = this.stats.ricochetShare;
    }
    const ranged = w.projSpeed[id] > 0;
    this.events.push({ t: 'attack', source: id, target: t, ranged });
    if (ranged) this.projectiles.push({ x: w.x[id], y: w.y[id], target: t, gen: w.gen[t], dmg, speed: w.projSpeed[id], source: id, crit, bounces, share, hit: [t] });
    else this.damage(t, dmg, id, crit);
  }
  /** Applies armor (GDD §4.1), lifesteal, and handles death. Returns damage dealt. */
  damage(t: number, raw: number, source: number, crit = false): number {
    const w = this.w;
    if (!w.alive[t]) return 0;
    const dealt = raw * (1 - E.armorReduction(w.armor[t], this.c.economy));
    w.hp[t] -= dealt;
    this.events.push({ t: 'damage', target: t, amount: dealt, crit, source });
    if (source === this.heroId && this.stats.lifesteal > 0 && w.alive[source])
      w.hp[source] = Math.min(w.maxHp[source], w.hp[source] + dealt * this.stats.lifesteal);
    if (w.hp[t] <= 0) this.die(t);
    return dealt;
  }
  private die(id: number) {
    const w = this.w, c = this.c;
    w.hp[id] = 0;
    this.events.push({ t: 'death', id, kind: w.kind[id], type: w.kind[id] === KIND.enemy ? this.enemyTypes[w.type[id]] : '', x: w.x[id], y: w.y[id] });
    if (w.kind[id] === KIND.enemy) {
      this.kills++;
      this.gold += w.gold[id];
      this.events.push({ t: 'gold', amount: w.gold[id], reason: w.flags[id] & FLAG.boss ? 'boss' : 'kill', x: w.x[id], y: w.y[id] });
      const h = this.heroId;
      if (w.alive[h] && w.dist(h, id) <= c.combat.xpShareRadius) {
        const before = this.hero.level, ups = addXp(this.hero, w.xp[id], c);
        if (ups) { this.syncHero(false); for (let l = before + 1; l <= this.hero.level; l++) this.events.push({ t: 'levelUp', level: l }); }
      }
      w.remove(id);
    } else if (w.kind[id] === KIND.hero) {
      w.alive[id] = 0; // the hero id is never reused
      this.respawnIn = Math.min(c.combat.respawnCap, c.combat.respawnBase + c.combat.respawnPerLevel * this.hero.level);
      this.events.push({ t: 'heroDied', respawnIn: this.respawnIn });
    } else if (w.kind[id] === KIND.bastion) {
      w.alive[id] = 0;
      this.state = 'lost';
      this.events.push({ t: 'gameOver', won: false, wave: this.wave });
    }
  }
  /** Copies derived hero stats into the world; on level-up the hero keeps the HP it had plus the gain. */
  syncHero(full: boolean) {
    const w = this.w, h = this.heroId, s = this.stats = heroStats(this.hero, this.c), d = this.hero.def;
    const oldMax = w.maxHp[h];
    w.maxHp[h] = s.hp; w.hp[h] = full ? s.hp : Math.min(s.hp, w.hp[h] + Math.max(0, s.hp - oldMax));
    w.dmg[h] = s.damage; w.armor[h] = s.armor; w.range[h] = d.range;
    w.atkInt[h] = s.interval / (1 + s.attackSpeed); w.speed[h] = d.moveSpeed;
  }

  private heroUpdate() {
    const w = this.w, h = this.heroId, c = this.c;
    if (!w.alive[h]) {
      if (this.state !== 'playing') return;
      this.respawnIn -= this.dt;
      if (this.respawnIn <= 0) {
        w.alive[h] = 1; w.hp[h] = w.maxHp[h]; w.x[h] = c.map.heroSpawn.x; w.y[h] = c.map.heroSpawn.y;
        this.heroMoveTo = null; this.focus = -1; this.events.push({ t: 'heroRespawned' });
      }
      return;
    }
    const f = c.map.fountain, inFountain = Math.hypot(w.x[h] - f.x, w.y[h] - f.y) <= f.radius;
    w.hp[h] = Math.min(w.maxHp[h], w.hp[h] + this.stats.hpRegen * (inFountain ? f.regenMult : 1) * this.dt);
    w.atkCd[h] -= this.dt;
    if (w.stun[h] > 0) { w.stun[h] -= this.dt; return; }

    let { dx, dy } = this.heroMove, moving = false;
    const l = Math.hypot(dx, dy);
    if (l > 0) {
      if (l > 1) { dx /= l; dy /= l; }
      w.x[h] += dx * w.speed[h] * this.dt; w.y[h] += dy * w.speed[h] * this.dt; moving = true;
    } else if (this.heroMoveTo) {
      if (this.moveToward(h, this.heroMoveTo.x, this.heroMoveTo.y, w.speed[h]) < 0.2) this.heroMoveTo = null; else moving = true;
    }
    // GDD §5: standing hero chases enemies within range + 6 m; a moving hero only hits what is already in range.
    let t = this.focus >= 0 && w.alive[this.focus] && w.gen[this.focus] === this.focusGen ? this.focus : -1;
    if (t < 0) {
      this.focus = -1;
      const look = moving ? w.range[h] : w.range[h] + c.combat.heroChaseExtra;
      t = w.validTarget(h);
      if (t < 0 || w.gap(h, t) > look) { t = this.nearest(h, look, TEAM.enemies); w.setTarget(h, t); }
    }
    if (t < 0) return;
    if (w.gap(h, t) <= w.range[h]) { if (w.atkCd[h] <= 0) this.attack(h, t); }
    else if (!moving) this.moveToward(h, w.x[t], w.y[t], w.speed[h]);
  }

  private enemyUpdate(id: number) {
    const w = this.w, c = this.c, b = this.bastionId;
    w.atkCd[id] -= this.dt;
    if (w.stun[id] > 0) { w.stun[id] -= this.dt; return; }
    const buildingsOnly = (w.flags[id] & FLAG.buildingsOnly) !== 0;
    let t = w.validTarget(id);
    if (t >= 0 && t !== b && w.gap(id, t) > c.combat.enemyAggroRadius + 3) t = -1; // lost the hero
    if (t < 0) {
      if (!buildingsOnly) t = this.nearest(id, c.combat.enemyAggroRadius, TEAM.defenders, j => w.kind[j] === KIND.hero);
      if (t < 0 && w.gap(id, b) <= w.range[id] + 1) t = b;
      w.setTarget(id, t);
    }
    if (t >= 0) {
      if (w.gap(id, t) <= w.range[id]) { if (w.atkCd[id] <= 0) this.attack(id, t); }
      else this.moveToward(id, w.x[t], w.y[t], w.speed[id]);
      return;
    }
    const road = this.roads[w.gate[id]], p = road[w.wp[id]];
    if (p) { if (this.moveToward(id, p[0], p[1], w.speed[id]) < 1) w.wp[id]++; }
    else this.moveToward(id, w.x[b], w.y[b], w.speed[id]);
  }

  private bastionUpdate(id: number) {
    const w = this.w;
    w.atkCd[id] -= this.dt;
    if (w.atkCd[id] > 0) return;
    const t = this.nearest(id, w.range[id], TEAM.enemies);
    if (t >= 0) this.attack(id, t);
  }

  private separate() {
    const w = this.w, half = this.c.map.size / 2;
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i] || w.speed[i] === 0) continue;
      this.grid.query(w.x[i], w.y[i], 3, j => {
        if (j <= i || !w.alive[j]) return;
        const dx = w.x[j] - w.x[i], dy = w.y[j] - w.y[i], rr = w.r[i] + w.r[j], d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 1e-8) return;
        const d = Math.sqrt(d2), push = (rr - d) / d;
        if (w.speed[j] === 0) { w.x[i] -= dx * push; w.y[i] -= dy * push; return; } // buildings do not move
        w.x[i] -= dx * push / 2; w.y[i] -= dy * push / 2; w.x[j] += dx * push / 2; w.y[j] += dy * push / 2;
      });
      w.x[i] = Math.max(-half, Math.min(half, w.x[i])); w.y[i] = Math.max(-half, Math.min(half, w.y[i]));
    }
  }

  private updateProjectiles() {
    const w = this.w, keep: Projectile[] = [];
    for (const p of this.projectiles) {
      const t = p.target;
      if (!w.alive[t] || w.gen[t] !== p.gen) continue;
      const dx = w.x[t] - p.x, dy = w.y[t] - p.y, d = Math.hypot(dx, dy), s = p.speed * this.dt;
      if (d > s + w.r[t]) { p.x += dx / d * s; p.y += dy / d * s; keep.push(p); continue; }
      const tx = w.x[t], ty = w.y[t];
      this.damage(t, p.dmg, p.source, p.crit);
      if (p.bounces > 0) { // archer «Рикошет»: bounce to the nearest enemy not hit yet, within 6 m
        let best = -1, bd = 6;
        this.grid.query(tx, ty, 6, j => {
          if (!w.alive[j] || w.team[j] !== TEAM.enemies || p.hit.includes(j)) return;
          const dd = Math.hypot(w.x[j] - tx, w.y[j] - ty);
          if (dd < bd) { bd = dd; best = j; }
        });
        if (best >= 0) keep.push({ ...p, x: tx, y: ty, target: best, gen: w.gen[best], dmg: p.dmg * p.share, crit: false, bounces: p.bounces - 1, hit: [...p.hit, best] });
      }
    }
    this.projectiles = keep;
  }

  private checkEnd() {
    if (this.state !== 'playing') return;
    if (this.wave >= this.c.economy.waveCount && !this.queue.length && this.enemyCountAlive() === 0) {
      this.state = 'won';
      this.events.push({ t: 'gameOver', won: true, wave: this.wave });
    }
  }
}
