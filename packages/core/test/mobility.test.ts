import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import { Game, heroStats, RETURN_SCROLL, RETURN_CHANNEL, AUTO_REPAIR_COOLDOWN } from '../src/index';

const away = (g: Game) => { g.w.x[g.heroId] = 44; g.w.y[g.heroId] = -20; };
const hp = (g: Game, fraction: number) => { g.w.hp[g.bastionId] = g.w.maxHp[g.bastionId] * fraction; };
const share = (g: Game) => g.w.hp[g.bastionId] / g.w.maxHp[g.bastionId];
describe('campaign mobility and defense', () => {
  it('moves all heroes 25% faster without gear; only the best boot speed applies', () => {
    for (const id of Object.keys(content.heroes)) {
      const g = new Game(1337, id);
      expect(g.stats.moveSpeed).toBeCloseTo(content.heroes[id].moveSpeed * 1.25);
    }
    const g = new Game(42, 'warrior');
    const base = g.stats.moveSpeed;
    g.hero.items = ['boots', 'boots', 'wind_boots'];
    const s = heroStats(g.hero);
    expect(s.moveSpeed).toBeCloseTo(base + 1.4);
    expect(s.agi).toBeGreaterThan(g.stats.agi);
    expect(heroStats(g.hero, g.c, true).moveSpeed).toBeCloseTo(8.7);
  });
  it('keeps the old speed through the last saved tick, then switches in place', () => {
    const g = new Game(2, 'mage', undefined, { mobilityThroughTick: 3 });
    for (let i = 0; i <= 3; i++) {
      expect(g.stats.moveSpeed).toBeCloseTo(content.heroes.mage.moveSpeed);
      g.step();
    }
    expect(g.stats.moveSpeed).toBeCloseTo(content.heroes.mage.moveSpeed * 1.25);
  });
  it('buys and stacks return scrolls, cancels without wasting one, and lands by the Bastion', () => {
    const g = new Game(27, 'warrior'); g.gold = 1000;
    for (let i = 0; i < 5; i++) expect(g.buy(RETURN_SCROLL, true)).toBe(true);
    expect(g.buy(RETURN_SCROLL, true)).toBe(false);
    expect(g.use(0)).toBe(false);
    expect(g.canReturnScroll()).toBe(false);
    away(g);
    expect(g.canReturnScroll()).toBe(true);
    g.push({ t: 'returnScroll' }); g.step();
    expect(g.returnAt).toBeGreaterThan(g.tick);
    expect(g.canReturnScroll()).toBe(false);
    g.push({ t: 'moveTo', x: 50, y: -20 }); g.step();
    expect(g.returnAt).toBe(0); expect(g.returnScrolls()).toBe(5); expect(g.canReturnScroll()).toBe(true);
    g.push({ t: 'returnScroll' }); g.step();
    g.run(Math.ceil(RETURN_CHANNEL / g.dt) + 1);
    expect(g.inPlaza()).toBe(true); expect(g.returnScrolls()).toBe(4);
    expect(g.itemCds[RETURN_SCROLL]).toBeGreaterThan(14); expect(g.canReturnScroll()).toBe(false);
  });
  it('purchases only at the configured threshold, from a remote hero, without overcharging', () => {
    const g = new Game(21, 'warrior'); g.gold = 500;
    hp(g, .66); g.push({ t: 'autoRepair', on: true }); g.step();
    expect(g.autoRepair).toBe(true); expect(g.gold).toBe(500);
    away(g); hp(g, .61); g.step();
    const cost = g.bastionPrice('repair')!;
    expect(g.gold).toBe(500 - cost); expect(share(g)).toBeCloseTo(.86);
    expect(g.autoRepairStatus()).toEqual({cost,shortfall:0,cooldown:AUTO_REPAIR_COOLDOWN,enabled:true});
    hp(g, .4); g.run(Math.ceil(AUTO_REPAIR_COOLDOWN / g.dt) - 1);
    expect(g.gold).toBe(500 - cost);
    g.step(); expect(g.gold).toBe(500 - 2 * cost);
    g.gold = cost - 1; hp(g, .4); g.run(Math.ceil(AUTO_REPAIR_COOLDOWN / g.dt) + 1);
    expect(g.gold).toBe(cost - 1); expect(share(g)).toBeCloseTo(.4);
    expect(g.autoRepairStatus()).toEqual({cost,shortfall:1,cooldown:0,enabled:true});
    g.push({t:'autoRepair',on:false}); g.step(); g.gold = 1000; g.step();
    expect(g.gold).toBe(1000);
  });
  it('applies one charge to the paying co-op player and carries the opt-in to the next map', () => {
    const g = new Game(2, 'mage', undefined, { coop: ['mage','warrior'] });
    g.push({t:'autoRepair',on:true,p:1}); g.step(); hp(g, .42); g.step();
    const cost = g.bastionPrice('repair')!;
    expect(g.gold).toBe(content.waves.startGold);
    g.view(1); expect(g.gold).toBe(content.waves.startGold - cost);
    const next = new Game(2, 'mage', undefined, { coop:['mage','warrior'], chapter: 2, carry:g.carryOut() });
    expect(next.autoRepair).toBe(false);
    next.view(1); expect(next.autoRepair).toBe(true);
  });
});
