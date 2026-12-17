// «Дары»: after a boss wave every player picks one of three random boons; they stack and change the hero.
import { describe, expect, it } from 'vitest';
import { BOONS, Game, rollBoons } from '../src/index';

type Inner = { wave: number; queue: unknown[]; waveBastionHp: number; waveClearTick: number; nextWaveIn: number; offerBoons(): void };
const inner = (g: Game) => g as unknown as Inner;

describe('boons', () => {
  it('are offered when a boss wave is cleared, and picking one applies it', () => {
    const g = new Game(3, 'warrior'), I = inner(g);
    I.wave = 5; I.queue = []; I.waveBastionHp = 1; I.waveClearTick = -1; I.nextWaveIn = 1e9;
    g.step();
    expect(g.boonOffer?.length).toBe(3);
    expect(new Set(g.boonOffer).size).toBe(3);
    const d0 = g.w.dmg[g.heroId];
    g.boonOffer = ['fury', 'vigor', 'greed'];
    g.push({ t: 'boon', i: 0 }); g.step();
    expect(g.boonOffer).toBeNull();
    expect(g.hero.boons).toEqual(['fury']);
    expect(g.w.dmg[g.heroId]).toBeCloseTo(d0 * 1.1, 3);
  });
  it('is not offered after an ordinary wave', () => {
    const g = new Game(3, 'warrior'), I = inner(g);
    I.wave = 4; I.queue = []; I.waveBastionHp = 1; I.waveClearTick = -1; I.nextWaveIn = 1e9;
    g.step();
    expect(g.boonOffer).toBeNull();
  });
  it('bots take one at once; capped boons stop being offered', () => {
    const g = new Game(3, 'mage', undefined, { autoLearn: true });
    inner(g).offerBoons();
    expect(g.hero.boons?.length).toBe(1);
    expect(g.boonOffer).toBeNull();
    const many = Array(4).fill('eye');
    for (let s = 0; s < 50; s++) { let k = s; expect(rollBoons(many, () => ((k = (k * 9301 + 49297) % 233280) / 233280))).not.toContain('eye'); }
    expect(BOONS.length).toBeGreaterThanOrEqual(12);
  });
  it('the same seed rolls the same offer (co-op pages stay in sync)', () => {
    const roll = () => { const g = new Game(11, 'warrior', undefined, { coop: ['warrior', 'mage'] }); inner(g).offerBoons(); const a = g.boonOffer; g.view(1); return [a, g.boonOffer]; };
    expect(roll()).toEqual(roll());
  });
});
