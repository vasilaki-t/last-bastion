// Shops, inventory, recipes, consumables, Bastion upgrades (GDD §7, spec 02 §4–5).
import { describe, expect, it } from 'vitest';
import { content } from '@lb/content';
import * as E from '@lb/economy';
import { Game, heroStats } from '../src/index';

function at(shop: string, gold = 1e5) {
  const g = new Game(1, 'warrior'); g.gold = gold;
  const s = content.map.shops.find(x => x.id === shop);
  if (s) { g.w.x[g.heroId] = s.x; g.w.y[g.heroId] = s.y; }
  else { g.w.x[g.heroId] = 0; g.w.y[g.heroId] = content.map.bastion.radius + 1; }
  return g;
}
const reasons = (g: Game) => g.events.filter(e => e.t === 'buyFailed').map(e => e.t === 'buyFailed' && e.reason);

describe('GDD-7 equipment', () => {
  it('buying needs the right shop nearby and enough gold', () => {
    const g = at('arcane');
    expect(g.buy('iron_sword')).toBe(false); // the sword is sold at the Forge
    const f = at('forge', 100);
    expect(f.buy('iron_sword')).toBe(false);
    expect(reasons(f)).toEqual(['gold']);
    expect(reasons(g)).toEqual(['tooFar']);
  });
  it('an item changes stats and costs its price', () => {
    const g = at('forge'), d0 = g.w.dmg[g.heroId], gold = g.gold;
    expect(g.buy('iron_sword')).toBe(true);
    expect(g.w.dmg[g.heroId] - d0).toBeCloseTo(12, 5);
    expect(gold - g.gold).toBe(250);
  });
  it('the inventory holds 6 slots', () => {
    const g = at('forge');
    for (let i = 0; i < 6; i++) expect(g.buy('leather_armor')).toBe(true);
    expect(g.buy('leather_armor')).toBe(false);
    expect(reasons(g)).toEqual(['slots']);
  });
  it('unique items cannot be doubled', () => {
    const g = at('forge');
    expect(g.buy('boots')).toBe(true);
    expect(g.buy('boots')).toBe(false);
    expect(g.w.speed[g.heroId]).toBeCloseTo(g.hero.def.moveSpeed + 1, 5);
  });
  it('a recipe needs its components, frees a slot and gives the artifact', () => {
    const g = at('forge');
    expect(g.buy('reaper_blade')).toBe(false); // no components
    g.buy('battle_axe'); g.buy('predator_claws');
    expect(g.buy('reaper_blade')).toBe(true);
    expect(g.hero.items).toEqual(['reaper_blade']);
    expect(heroStats(g.hero).critMult).toBe(2.5);
  });
  it('selling gives back 50%, only at a shop', () => {
    const g = at('forge'), gold = g.gold;
    g.buy('chainmail'); g.sell(0);
    expect(gold - g.gold).toBe(250);
    const far = at('forge'); far.buy('chainmail'); far.w.x[far.heroId] = 40;
    expect(far.sell(0)).toBe(false);
  });
});

describe('GDD-7 consumables', () => {
  it('potions stack up to 5 in one slot and heal 450 over 5 s', () => {
    const g = at('arcane'), h = g.heroId;
    for (let i = 0; i < 5; i++) expect(g.buy('potion_health')).toBe(true);
    expect(g.buy('potion_health')).toBe(false);
    expect(g.hero.items).toEqual(['potion_health']);
    g.w.hp[h] = 100;
    g.use(0);
    g.w.x[h] = 40; g.w.y[h] = 40; // away from the fountain
    const before = g.w.hp[h];
    for (let i = 0; i < 100; i++) g.step();
    const regen = heroStats(g.hero).hpRegen * 5;
    expect(g.w.hp[h] - before).toBeCloseTo(450 + regen, -1);
    expect(g.hero.stacks.potion_health).toBe(4);
  });
  it('the Scroll of fury gives +30% damage for 15 s', () => {
    const g = at('arcane');
    g.buy('scroll_fury'); g.use(0);
    expect(g.furyT).toBe(15);
    expect(g.hero.items).toEqual([]);
  });
});

describe('spec 02 §5 experience and stats shops', () => {
  it('a tome gives 25% of the level and is limited to 3 per wave', () => {
    const g = at('xp_altar'), price = g.tomePrice();
    expect(g.buyTome()).toBe(true);
    expect(g.hero.xp).toBe(E.tomeXp(1));
    expect(price).toBe(E.tomePrice(1));
    g.buyTome(); g.buyTome();
    expect(g.buyTome()).toBe(false);
    expect(reasons(g)).toEqual(['tomeLimit']);
  });
  it('the tome limit resets with a new wave', () => {
    const g = at('xp_altar');
    g.buyTome(); g.buyTome(); g.buyTome();
    g.push({ t: 'callWave' }); g.step();
    g.w.x[g.heroId] = content.map.shops[0].x; g.w.y[g.heroId] = content.map.shops[0].y;
    expect(g.buyTome()).toBe(true);
  });
  it('+2 to a stat; the next one costs 7.3% more', () => {
    const g = at('training'), hp0 = g.w.maxHp[g.heroId];
    expect(g.buyStat('str')).toBe(true);
    expect(g.w.maxHp[g.heroId] - hp0).toBeCloseTo(2 * content.stats.perStr.hp, 5);
    expect(g.statPrice('str')).toBe(E.statPrice(1));
    expect(g.statPrice('agi')).toBe(E.statPrice(0));
  });
});

describe('spec 02 §5 Bastion upgrades', () => {
  it('hp, armor and attack upgrades, 5 levels each', () => {
    const g = at('bastion'), b = g.bastionId, hp0 = g.w.maxHp[b];
    expect(g.upgradeBastion('hp')).toBe(true);
    expect(g.w.maxHp[b] - hp0).toBeCloseTo(content.bastion.hp * 0.2, 3);
    for (let i = 0; i < 5; i++) g.upgradeBastion('armor');
    expect(g.bastionLevels.armor).toBe(5);
    expect(g.upgradeBastion('armor')).toBe(false);
    expect(g.upgradeBastion('dps')).toBe(true);
    expect(g.w.dmg[b]).toBeCloseTo(content.bastion.dps * 1.3, 3);
  });
  it('repair restores 25% and is refused at full health', () => {
    const g = at('bastion'), b = g.bastionId;
    expect(g.upgradeBastion('repair')).toBe(false);
    g.w.hp[b] = 1000;
    expect(g.upgradeBastion('repair')).toBe(true);
    expect(g.w.hp[b]).toBeCloseTo(1000 + g.w.maxHp[b] * 0.25, 3);
  });
  it('the Guardian armor aura adds 3 armor to the Bastion while the hero is near', () => {
    const g = at('arcane'); g.buy('ring_regen');
    const f = content.map.shops.find(x => x.id === 'forge')!; g.w.x[g.heroId] = f.x; g.w.y[g.heroId] = f.y;
    g.buy('chainmail');
    expect(g.buy('guardian_armor')).toBe(true);
    g.w.x[g.heroId] = 0; g.w.y[g.heroId] = 6; g.step();
    expect(g.w.armor[g.bastionId]).toBe(content.bastion.armor + 3);
    g.w.x[g.heroId] = 40; g.step();
    expect(g.w.armor[g.bastionId]).toBe(content.bastion.armor);
  });
});

describe('commands', () => {
  it('shop actions also work as commands', () => {
    const g = at('forge');
    g.push({ t: 'buy', item: 'iron_sword' }); g.step();
    expect(g.hero.items).toEqual(['iron_sword']);
  });
});
