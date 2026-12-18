// Campaign of 50 waves, endless mode, difficulty levels (spec 09, spec 03 §8).
import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game, KIND } from '../src/index';

const jump = (g: Game, wave: number) => { while (g.wave < wave) { g.push({ t: 'callWave' }); g.step(); } };

describe('modes', () => {
  it('the campaign has 50 waves with bosses at 40 and 50', () => {
    expect(content.economy.waveCount).toBe(50);
    expect(Object.values(content.enemies).filter(e => e.boss).map(e => e.boss).sort((a, b) => a! - b!)).toEqual([10, 20, 30, 40, 50]);
  });
  it('without endless mode the waves stop at 50', () => {
    const g = new Game(1, 'archer'); g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId] = 1e12;
    jump(g, 50);
    g.push({ t: 'callWave' }); g.step();
    expect(g.wave).toBe(50);
  });
  it('endless mode keeps going and cycles bosses (wave 60 → the Stone guardian again)', () => {
    const g = new Game(1, 'archer', undefined, { endless: true }); g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId] = 1e12;
    const bosses: string[] = [];
    for (let i = 0; i < 60; i++) { g.push({ t: 'callWave' }); g.step(); for (const e of g.events) if (e.t === 'waveStarted' && e.boss) bosses.push(e.boss); g.events.length = 0; }
    expect(g.wave).toBe(60);
    expect(bosses).toEqual(['guardian', 'guardian', 'swarm_queen', 'swarm_queen', 'rift_lord', 'rift_lord', 'frost_titan', 'frost_titan', 'void_herald', 'void_herald', 'guardian', 'guardian']);
  });
  it('difficulty scales enemy HP and the Bastion (Hell vs Normal HP ratio, Bastion ×0.7)', () => {
    const n = new Game(1, 'mage'), h = new Game(1, 'mage', undefined, { difficulty: 'hell' });
    expect(h.w.maxHp[h.bastionId]).toBeCloseTo(n.w.maxHp[n.bastionId] * 0.7, 3);
    const a = n.spawnEnemyAt('raider', 0, 30), b = h.spawnEnemyAt('raider', 0, 30);
    expect(h.w.maxHp[b] / n.w.maxHp[a]).toBeCloseTo(2.99 / 1.3, 5); // Hell vs Normal multipliers
    expect(h.w.kind[b]).toBe(KIND.enemy);
  });
});

describe('wave count and the final battle', () => {
  it('a 20-wave game ends with a boss at every portal; it is won only when all fall', () => {
    const g = new Game(1, 'warrior', undefined, { waves: 20 }), w = g.w; w.hp[g.bastionId] = w.maxHp[g.bastionId] = 1e12;
    expect(g.lastWave).toBe(20);
    let final: string[] = [];
    for (let i = 0; i < 20 * 60 * 30 && g.state === 'playing' && !final.length; i++) {
      if (g.wave < 20 && i % 20 === 0) g.push({ t: 'callWave' });
      for (let k = 0; k < w.n; k++) if (w.alive[k] && w.kind[k] === 1 && !(w.flags[k] & 8)) g.damage(k, 1e15, g.heroId); // sweep the waves (their bosses too)
      g.step(); for (const e of g.events) if (e.t === 'finalBattle') final = e.bosses; g.events.length = 0;
    }
    expect(final.length).toBe(g.c.map.gates.length);
    expect(g.state).toBe('playing');
    for (let k = 0; k < w.n; k++) if (w.alive[k] && w.kind[k] === 1 && (w.flags[k] & 2)) expect(w.maxHp[k]).toBeGreaterThan(w.maxHp[g.heroId] * 3);
    for (const id of [...g.waitingBosses]) {
      expect(g.damage(id, 1e15, g.heroId)).toBe(0);
      w.x[g.heroId] = w.x[id]; w.y[g.heroId] = w.y[id];
      g.step();
      expect(g.waitingBosses.has(id)).toBe(false);
      g.damage(id, 1e15, g.heroId);
    }
    g.step(); g.step();
    expect(g.state).toBe('won');
  });
});
