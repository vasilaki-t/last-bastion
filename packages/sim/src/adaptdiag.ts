// Per-wave inputs of adaptive difficulty for one bot game: `tsx packages/sim/src/adaptdiag.ts <hero> [seed] [strategy]`.
import { content } from '@lb/content';
import { Game } from '@lb/core';
import { newBot, botCommands } from './bot';
const hero = process.argv[2] ?? 'warrior', seed = Number(process.argv[3] ?? 200), st = process.argv[4] ?? 'balanced';
const g = new Game(seed, hero, content, { autoLearn: true, adaptive: true }); const bot = newBot(content.strategies.find(s => s.id === st)!, seed);
const G = g as unknown as Record<string, number>; let lastWave = g.wave;
while (g.state === 'playing' && g.tick < 200_000) {
  for (const c of botCommands(g, bot)) g.push(c);
  if (g.wave !== lastWave || g.nextWaveIn <= g.dt) {
    if (g.nextWaveIn <= g.dt && G.waveBastionHp >= 0) { const w = g.w, lost = (G.waveBastionHp - w.hp[g.bastionId]) / w.maxHp[g.bastionId];
      console.log(`w${g.wave} lost ${(lost * 100).toFixed(1)}% deaths ${G.waveDeaths} alive ${g.enemyCountAlive()} queue ${(G as unknown as { queue: unknown[] }).queue.length} clear ${G.waveClearTick < 0 ? '-' : ((G.waveClearTick - Math.max(0, G.waveSpawnedTick)) * g.dt).toFixed(0) + 's'} adapt ${g.adapt.toFixed(2)}`); }
    lastWave = g.wave;
  }
  g.step(); g.events.length = 0;
}
console.log(g.state, g.wave);
