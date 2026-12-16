// Simple headless player for the combat simulator: keeps the hero on the enemy closest to the Bastion.
import { Game, KIND, TEAM, type Command } from '@lb/core';

export function botCommand(g: Game): Command | null {
  if (g.tick % 10 !== 0) return null;
  const w = g.w, h = g.heroId, b = g.bastionId;
  if (!w.alive[h]) return null;
  let best = -1, bd = Infinity;
  for (let i = 0; i < w.n; i++) {
    if (!w.alive[i] || w.kind[i] !== KIND.enemy || w.team[i] !== TEAM.enemies) continue;
    const d = w.dist(i, b);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) return { t: 'moveTo', x: g.c.map.fountain.x, y: g.c.map.fountain.y };
  return w.gap(h, best) > w.range[h] + 4 ? { t: 'moveTo', x: w.x[best], y: w.y[best] } : { t: 'move', dx: 0, dy: 0 };
}

/** Plays a whole game headless; returns the outcome. */
export function playHeadless(seed: number, hero: string, maxTicks = 200_000) {
  const g = new Game(seed, hero);
  while (g.state === 'playing' && g.tick < maxTicks) {
    const cmd = botCommand(g); if (cmd) g.push(cmd);
    g.step(); g.events.length = 0;
  }
  return { state: g.state, wave: g.wave, level: g.hero.level, kills: g.kills, ticks: g.tick, bastionHp: g.w.hp[g.bastionId] };
}
