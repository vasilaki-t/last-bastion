// Adaptive difficulty: after each wave the enemy strength drifts with how the wave went (deterministically).
import { describe, expect, it } from 'vitest';
import { Game, KIND } from '../src/index';

/** Runs until `waves` have started; `clean` kills every enemy the moment it appears (a dominant player). */
function play(g: Game, waves: number, clean: boolean, hold = false) {
  const w = g.w;
  while (g.state === 'playing' && g.wave < waves && g.tick < 200_000) {
    if (hold) { w.x[g.heroId] = -60; w.y[g.heroId] = -60; } // the hero stays out of the fight
    if (clean) for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === KIND.enemy) w.hp[i] = 0;
    g.step(); g.events.length = 0;
  }
}

describe('adaptive difficulty', () => {
  it('is off unless asked for', () => {
    const g = new Game(5, 'warrior'); play(g, 6, true);
    expect(g.adaptive).toBe(false); expect(g.adapt).toBe(1);
  });
  it('strengthens the enemies while waves are cleared fast and clean', () => {
    const g = new Game(5, 'warrior', undefined, { adaptive: true }); play(g, 14, true);
    expect(g.adapt).toBeGreaterThan(1.01); expect(g.adapt).toBeLessThanOrEqual(Game.ADAPT_MAX);
  });
  it('weakens them when the Bastion takes a beating, and scales new enemies', () => {
    const g = new Game(5, 'warrior', undefined, { adaptive: true }); play(g, 10, false, true);
    expect(g.adapt).toBeLessThan(0.95); expect(g.adapt).toBeGreaterThanOrEqual(Game.ADAPT_MIN);
    const ref = new Game(5, 'warrior'); play(ref, 10, false, true);
    const hpOf = (x: Game) => { let m = 0; for (let i = 0; i < x.w.n; i++) if (x.w.alive[i] && x.w.kind[i] === KIND.enemy && !(x.w.flags[i] & 1)) m = Math.max(m, x.w.maxHp[i]); return m; };
    if (hpOf(g) > 0 && hpOf(ref) > 0) expect(hpOf(g)).toBeLessThan(hpOf(ref));
  });
  it('is deterministic (co-op lockstep)', () => {
    const a = new Game(9, 'mage', undefined, { adaptive: true }), b = new Game(9, 'mage', undefined, { adaptive: true });
    play(a, 7, false, true); play(b, 7, false, true);
    expect(a.adapt).toBe(b.adapt); expect(a.stateHash()).toBe(b.stateHash());
  });
});
