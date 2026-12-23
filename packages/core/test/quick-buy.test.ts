import { describe, expect, it } from 'vitest';
import { content, type ItemDef } from '@lb/content';
import { Game, ITEM_SLOTS, emptyBonus, type ExpeditionRun } from '../src';
import { fitsStoryRole, nextQuickBuy, pickQuickBuy, pickPassPrep } from '../../debug-view/src/quickBuy';

const shop = (g: Game, id = 'forge') => {
  const p = g.c.map.shops.find(p => p.id === id)!;
  g.w.x[g.heroId] = p.x;
  g.w.y[g.heroId] = p.y;
};
const gWith = (items: ItemDef[]) => {
  const g = new Game(14, 'warrior', { ...content, items });
  g.gold = 500;
  shop(g);
  return g;
};
const gear = (id: string, mods: ItemDef['mods'], extra: Partial<ItemDef> = {}): ItemDef =>
  ({ id, name: id, shop: 'forge', price: 100, mods, ...extra });

describe('one-tap gear shopping', () => {
  it('covers every primary attribute in every chapter on real heroes without class locks', () => {
    for (let chapter = 1; chapter <= 5; chapter++) {
      for (const hero of Object.values(content.heroes)) {
        const id = Object.keys(content.heroes).find(id => content.heroes[id] === hero)!;
        const g = new Game(14, id, undefined, { chapter });
        expect(content.items.some(i => (i.chapter ?? 1) === chapter && !i.consumable && (i.mods?.[hero.primary] ?? 0) > 0)).toBe(true);
        g.gold = 1000; shop(g, 'arcane');
        const choice = pickQuickBuy(g, 'arcane', false);
        expect(choice, id).not.toBeNull();
        expect(choice!.item.consumable, id).toBeFalsy();
        const before={...g.stats};
        expect(g.buy(choice!.item.id), id).toBe(true);
        for(const key of Object.keys(choice!.delta) as (keyof typeof before)[])expect(g.stats[key]-before[key],id+':'+key).toBeCloseTo(choice!.delta[key]!,7);
        expect(g.gold, id).toBe(1000 - choice!.cost);
        expect(g.hero.items, id).toContain(choice!.item.id);
      }
    }
  });
  it('chooses the matching primary attribute given an equal-price choice and does not mutate anything', () => {
    const candidates = (['str', 'agi', 'int'] as const).map(key => gear(key, { [key]: 6 }));
    for (const [id, hero] of Object.entries(content.heroes)) {
      const g = new Game(14, id, { ...content, items: candidates });
      shop(g); g.gold = 100;
      expect(pickQuickBuy(g, 'forge')?.item.id, id).toBe(hero.primary);
      expect(g.gold).toBe(100);
      expect(g.hero.items).toEqual([]);
      expect(g.events).toEqual([]);
    }
  });
  it('respects gold, chapter, shop distance, consumables and prevents useless backpack overflow', () => {
    const useful = gear('useful', { damage: 8 });
    const g = gWith([ useful, gear('future', { damage: 1000 }, { chapter: 2 }), gear('potion', { damage: 1000 }, { consumable: true }) ]);
    g.gold = 99;
    expect(pickQuickBuy(g, 'forge')).toBeNull();
    g.gold = 100;
    expect(pickQuickBuy(g, 'forge')?.item.id).toBe('useful');
    g.w.x[g.heroId] = 9999; g.w.y[g.heroId] = 9999;
    expect(pickQuickBuy(g, 'forge')).toBeNull();
    shop(g); g.hero.items = Array(ITEM_SLOTS).fill('useful');
    expect(pickQuickBuy(g, 'forge')).toBeNull();
  });
  it('allows a stat-preserving craft to free a slot, but not active, paid or weaker-stat substitutions', () => {
    const old = gear('old', { armor: 2 });
    const packed = gear('packed', { damage: 1 });
    const bad = gear('bad', { damage: 100 }, { recipe: { components: ['old'], cost: 100 } });
    const good = gear('good', { damage: 5, armor: 2 }, { recipe: { components: ['old', 'packed'], cost: 60 } });
    const fillers = gear('fillers', {});
    const g = gWith([old, packed, bad, good, fillers]);
    g.hero.items = [...Array(ITEM_SLOTS - 1).fill('fillers'), 'old'];
    g.hero.backpack = ['packed'];
    expect(pickQuickBuy(g, 'forge')).toMatchObject({ item: good, cost: 60, kind: 'craft', consumed: ['old', 'packed'], delta:{damage:5} });
    g.hero.itemLevels.old = 2;
    expect(pickQuickBuy(g, 'forge')).toBeNull();
    delete g.hero.itemLevels.old;
    packed.active = { cooldown: 1, target: 'self', effects: [] };
    expect(pickQuickBuy(g, 'forge')).toBeNull();
  });
  it('does not offer additions capped by nonstacking boots, upgrades in the backpack, or maxed upgrades', () => {
    const boots = gear('boots', { moveSpeed: 1 });
    const heavy = gear('wind_boots', { moveSpeed: 2 });
    const blade = gear('blade', { damage: 1 }, { levels: { max: 2, perLevel: { damage: 4 }, upgradeCost: [70] } });
    const g = gWith([boots, heavy, blade]);
    g.hero.items = ['wind_boots'];
    g.hero.backpack = ['blade'];
    expect(pickQuickBuy(g, 'forge')).toBeNull();
    g.hero.items.push('blade');g.hero.backpack = [];
    expect(pickQuickBuy(g, 'forge')).toMatchObject({ item: blade, cost: 70, kind: 'upgrade', delta:{damage:4} });
    expect(g.buy('blade')).toBe(true);
    expect(pickQuickBuy(g, 'forge')).toBeNull();
  });
  it('favors role gear on comparable stats and does not consume a separate goal for a sidegrade',()=>{
    const armor=gear('titan_plate',{str:5,armor:3});
    const alt=gear('alt',{str:5,armor:3});
    const side=gear('side',{str:18,armor:20},{price:undefined,recipe:{components:['titan_plate'],cost:425}});
    const g=gWith([armor,alt,side]);g.gold=100;
    expect(pickQuickBuy(g,'forge')?.item.id).toBe(armor.id);
    expect(g.buy(armor.id)).toBe(true);
    g.gold=1000;
    expect(pickQuickBuy(g,'forge')?.item.id).not.toBe(side.id);
  });
});

it('distinguishes a spell purchase from generic armor without making items class-locked',()=>{
  const ward=gear('plain_guard',{armor:6,hpRegen:1});
  const staff=gear('mana_rod',{int:6,spellPower:0.15});
  expect(fitsStoryRole(ward,'int')).toBe(false);
  expect(fitsStoryRole(staff,'int')).toBe(true);
  expect(fitsStoryRole(staff,'agi')).toBe(false);
  const normal=gWith([staff]);
  expect(normal.buy(staff.id)).toBe(true);
});

it('shows the cheapest useful future target without changing gold or allowing a purchase',()=>{
  const a=gear('soon',{damage:5},{price:150});
  const b=gear('later',{damage:60},{price:400});
  const g=gWith([a,b,gear('irrelevant',{}, {price:105})]);g.gold=100;
  expect(pickQuickBuy(g,'forge')).toBeNull();
  expect(nextQuickBuy(g,'forge')).toMatchObject({item:a,cost:150,delta:{damage:5}});
  expect(g.gold).toBe(100);expect(g.hero.items).toEqual([]);
  expect(g.buy('soon')).toBe(false);
  g.gold=150;expect(pickQuickBuy(g,'forge')?.item.id).toBe('soon');
  expect(g.buy('soon')).toBe(true);expect(g.gold).toBe(0);
});

it('offers legal paid first-Titan preparation across all hero classes',()=>{
 for(const hero of Object.keys(content.heroes)){
  const g=new Game(41,hero,undefined,{chapter:2});
  g.gold=1200;shop(g);
  const first=pickPassPrep(g);
  expect(first,hero).not.toBeNull();
  const q=first!,cash=g.gold;
  expect(q.cost).toBeGreaterThan(0);expect(q.cost).toBeLessThanOrEqual(cash);
  expect(Object.values(q.delta).every(n=>n>=0)).toBe(true);
  expect(g.hero.items).toHaveLength(0);
  g.buy(q.item.id,true,q.keep);
  expect(g.gold).toBe(cash-q.cost);expect(g.hero.items).toContain(q.item.id);
  g.w.x[g.heroId]=g.c.map.size/2-1;g.w.y[g.heroId]=g.c.map.size/2-1;
  expect(pickPassPrep(g)).toBeNull();
 }
});

it('does not tell an expedition archer to save for footwear which the real shop forbids',()=>{
 const expedition:ExpeditionRun={id:'quickboots142',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
 const g=new Game(42,'archer',undefined,{expedition});g.gold=884;
 g.hero.items=['pilgrim_boots','frost_orb','tunic','spell_tome','iron_ring','giant_belt','sage_amulet','warden_bracers'];
 expect(g.raidGear).toBe(true);
 expect(nextQuickBuy(g,'forge')?.item.id).not.toBe('wind_boots');
 // Even an explicit role filter must not yield an impossible purchase.
 g.gold=2000;expect(pickQuickBuy(g,'forge',true,i=>i.id==='wind_boots')).toBeNull();
 expect(g.buy('wind_boots',true)).toBe(false);
 expect(g.events.at(-1)).toMatchObject({t:'buyFailed',reason:'boots'});
});
