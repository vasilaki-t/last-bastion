// Simple headless player for the combat simulator: keeps the hero on the enemy closest to the Bastion
// and uses abilities according to each ability's `botUse` hint in the hero config.
import { Game, KIND, TEAM, type Command, type SkillKey } from '@lb/core';

export function botCommands(g: Game): Command[] {
  if (g.tick % 10 !== 0) return [];
  const w = g.w, h = g.heroId, b = g.bastionId, out: Command[] = [];
  if (!w.alive[h]) return out;
  let best = -1, bd = Infinity;
  for (let i = 0; i < w.n; i++) {
    if (!w.alive[i] || w.kind[i] !== KIND.enemy) continue;
    const d = w.dist(i, b);
    if (d < bd) { bd = d; best = i; }
  }
  const near = (r: number) => { let k = 0; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.team[i] === TEAM.enemies && w.gap(h, i) <= r) k++; return k; };
  for (const key of ['R', 'Q', 'W', 'E'] as SkillKey[]) {
    const a = g.ability(key);
    if (!a?.effects || !g.canCast(key)) continue;
    const r = a.botRadius ?? 5;
    if (a.botUse === 'aoe' && (near(r) >= 3 || (a.target === 'cluster' && near(12) >= 3))) out.push({ t: 'cast', key });
    else if (a.botUse === 'target' && near(r) >= 1) out.push({ t: 'cast', key });
    else if (a.botUse === 'escape' && w.hp[h] < w.maxHp[h] * 0.35 && near(r) >= 1) out.push({ t: 'cast', key });
  }
  if (best < 0) out.push({ t: 'moveTo', x: g.c.map.fountain.x, y: g.c.map.fountain.y });
  else out.push(w.gap(h, best) > w.range[h] + 4 ? { t: 'moveTo', x: w.x[best], y: w.y[best] } : { t: 'move', dx: 0, dy: 0 });
  return out;
}
/** Backwards-compatible single command (first one). */
export const botCommand = (g: Game): Command | null => botCommands(g)[0] ?? null;

/** Plays a whole game headless; returns the outcome. */
export function playHeadless(seed: number, hero: string, maxTicks = 200_000) {
  const g = new Game(seed, hero, undefined, { autoLearn: true });
  let casts = 0;
  while (g.state === 'playing' && g.tick < maxTicks) {
    for (const c of botCommands(g)) g.push(c);
    g.step();
    for (const e of g.events) if (e.t === 'cast') casts++;
    g.events.length = 0;
  }
  return { state: g.state, wave: g.wave, level: g.hero.level, kills: g.kills, ticks: g.tick, bastionHp: g.w.hp[g.bastionId], casts };
}
