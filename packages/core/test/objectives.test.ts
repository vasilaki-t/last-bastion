import { expect, it } from 'vitest';
import { chapters } from '@lb/content';
import { enemyCount } from '@lb/economy';
import { FLAG, Game, KIND } from '../src/index';

it.each(chapters.map(ch => ch.id))('chapter %i signals the actual rush and siege without adding spawns', chapter => {
  const offset = chapter % 2 === 0 ? 1 : 0;
  for (const wave of [3 + offset, 11 + offset]) {
    const g = new Game(42, 'warrior', undefined, { chapter });
    g.wave = wave - 1;
    expect(g.nextWaveObjective()).toBe(wave < 10 ? 'rush' : 'siege');
    g.push({ t: 'callWave' }); g.step();
    const event = g.events.find(e => e.t === 'waveStarted');
    expect(event).toMatchObject({ wave, objective: wave < 10 ? 'rush' : 'siege', affix: undefined });
    const types: string[] = [], w = g.w;
    for (let t = 0; t < 500 && types.length < enemyCount(wave); t++) {
      for (let i = 0; i < w.n; i++) {
        if (!w.alive[i] || w.kind[i] !== KIND.enemy || w.flags[i] & FLAG.neutral) continue;
        types.push(g.enemyTypes[w.type[i]]); w.remove(i);
      }
      g.step();
    }
    expect(types).toHaveLength(enemyCount(wave));
    expect(g.enemyCountAlive()).toBe(0);
    if (wave < 10) {
      expect(types.filter(id => id === 'hound').length).toBeGreaterThanOrEqual(Math.ceil(types.length / 3));
      expect(types).not.toContain('catapult');
    } else {
      expect(types.filter(id => id === 'catapult')).toHaveLength(1);
      expect(types).toContain('raider');
    }
  }
});

it('does not preview a locked siege unit or a wave beyond the final one', () => {
  const g = new Game(42, 'warrior');
  g.wave = 0;
  expect(g.nextWaveObjective()).toBeUndefined();
  g.wave = g.lastWave;
  expect(g.nextWaveObjective()).toBeUndefined();
});
