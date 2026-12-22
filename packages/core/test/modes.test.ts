// Campaign of 50 waves, endless mode, difficulty levels (spec 09, spec 03 §8).
import { describe, expect, it } from 'vitest';
import { content, DIFFICULTY_IDS, WIN_TARGET, BOSS_VARIANT_IDS } from '@lb/content';
import { Game, KIND, FLAG } from '../src/index';

const jump = (g: Game, wave: number) => {
  for(let tick=0;g.wave<wave&&tick<100000&&g.state==='playing';tick++){
    for(let i=0;i<g.w.n;i++)if(g.w.alive[i]&&g.w.kind[i]===KIND.enemy&&!(g.w.flags[i]&FLAG.neutral))g.w.remove(i);
    if(!g.waveHold())g.push({t:'callWave'});g.step();g.events.length=0;
  }
  expect(g.wave).toBe(wave);
};

describe('modes', () => {
  it('the campaign has 50 waves with bosses at 40 and 50', () => {
    expect(content.economy.waveCount).toBe(50);
    expect(Object.entries(content.enemies).filter(([id,e]) => e.boss && !BOSS_VARIANT_IDS.includes(id)).map(([,e]) => e.boss).sort((a, b) => a! - b!)).toEqual([10, 20, 30, 40, 50]);
  });
  it('without endless mode the waves stop at 50', () => {
    const g = new Game(1, 'archer'); g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId] = 1e12;
    jump(g, 50);
    g.push({ t: 'callWave' }); g.step();
    expect(g.wave).toBe(50);
  });
  it('endless mode keeps going and cycles bosses (wave 60 → the Stone guardian again)', () => {
    const enemies=Object.fromEntries(Object.entries(content.enemies).filter(([id])=>!BOSS_VARIANT_IDS.includes(id)));
    const g = new Game(1, 'archer', { ...content, enemies }, { endless: true }); g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId] = 1e12;
    const bosses: string[] = [];
    for (let i = 0; i < 60; i++) { g.push({ t: 'callWave' }); g.step(); for (const e of g.events) if (e.t === 'waveStarted' && e.boss) bosses.push(e.boss); g.events.length = 0; }
    expect(g.wave).toBe(60);
    expect(bosses.map(id=>content.enemies[id].boss)).toEqual([10,10,20,20,30,30,40,40,50,50,10,10]);
  });
  it('four preset target rates correspond to monotonically stronger enemies, also in expeditions', () => {
    expect(Object.keys(content.difficulty)).toEqual(DIFFICULTY_IDS);
    expect(DIFFICULTY_IDS.map(id=>WIN_TARGET[id])).toEqual([70,50,30,10]);
    for(const expedition of [undefined,{id:'bastionnew',bonus:[{str:0,agi:0,int:0}]}]) {
      const games=DIFFICULTY_IDS.map(difficulty=>new Game(1,'mage',undefined,{difficulty,expedition}));
      expect(games.map(g=>g.difficultyId)).toEqual(DIFFICULTY_IDS);
      for(let i=1;i<games.length;i++){
        const [low,high]=[games[i-1],games[i]],a=low.spawnEnemyAt('raider',0,30),b=high.spawnEnemyAt('raider',0,30);
        expect(high.w.maxHp[b]).toBeGreaterThan(low.w.maxHp[a]);
        expect(high.w.dmg[b]).toBeGreaterThan(low.w.dmg[a]);
        expect(high.w.kind[b]).toBe(KIND.enemy);
      }
    }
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
