import { expect, it } from 'vitest';
import { Game, ITEM_SLOTS, PACK_SLOTS, emptyBonus } from '../src';

const equipNine = (g:Game) => {
  const forge = g.c.map.shops.find(p=>p.id==='forge')!;
  g.w.x[g.heroId]=forge.x;g.w.y[g.heroId]=forge.y;g.gold=100000;
  for(let i=0;i<9;i++) expect(g.buy('iron_sword')).toBe(true);
};

it('all nine starting equipment slots grant stats, the tenth goes into the separate backpack', () => {
  const g=new Game(2,'warrior');
  const damage=g.stats.damage;
  expect([ITEM_SLOTS,PACK_SLOTS]).toEqual([9,6]);
  equipNine(g);
  expect(g.stats.damage-damage).toBeCloseTo(9*12);
  expect(g.buy('battle_axe')).toBe(true);
  expect(g.hero.backpack).toEqual(['battle_axe']);
  expect(g.stats.damage-damage).toBeCloseTo(9*12);
  expect(g.fromBackpack(0)).toBe(false);
  expect(g.toBackpack(0)).toBe(true);
  expect(g.fromBackpack(0)).toBe(true);
  expect(g.hero.items).toHaveLength(9);
  expect(g.stats.damage-damage).toBeCloseTo(8*12+25);
});

it('can craft in a full loadout using an equipped component and upgrade without taking another slot', () => {
  const g=new Game(3,'warrior');
  equipNine(g);
  const item=g.item('duelist_blade')!;
  const recipe=g.recipePlan(item);
  expect(recipe.use).toContain('iron_sword');
  const gold=g.gold;
  expect(g.buy(item.id)).toBe(true);
  expect(g.gold).toBe(gold-recipe.cost);
  expect(g.hero.items).toHaveLength(9);
  expect(g.buy(item.id)).toBe(true);
  expect(g.hero.itemLevels[item.id]).toBe(2);
  expect(g.hero.items).toHaveLength(9);
  expect(g.hero.backpack).toEqual([]);
});

it('nine active slots belong to each player, not to the co-op session', () => {
  const g=new Game(5,'warrior',undefined,{coop:['warrior','archer']});
  equipNine(g);
  g.view(1);
  expect(g.hero.items).toEqual([]);
  equipNine(g);
  expect(g.buy('battle_axe')).toBe(true);
  expect(g.hero.backpack).toEqual(['battle_axe']);
  g.view(0);
  expect(g.hero.items).toHaveLength(9);
  expect(g.hero.backpack).toEqual([]);
});

it('expeditions start with nine slots and all nine equipped items carry into the next chapter', () => {
  const expedition = new Game(9,'warrior',undefined,{expedition:{id:'slotcheck1',bonus:[emptyBonus()]}});
  expect(expedition.expedition).toBeDefined();
  equipNine(expedition);
  expect(expedition.hero.items).toHaveLength(9);
  const campaign=new Game(10,'warrior');
  equipNine(campaign);
  const next=new Game(10,'warrior',undefined,{chapter:2,carry:campaign.carryOut()});
  expect(next.hero.items).toEqual(campaign.hero.items);
});
