import {expect,it} from 'vitest';
import {FifthBattle} from '../../debug-view/src/fifthStrike';
import {fitsStoryRole,pickQuickBuy,pickStoryCrossShop,pickStoryWornUpgrade} from '../../debug-view/src/quickBuy';

it('offers a non-destructive role option without changing the default purchase',()=>{
 const g=new FifthBattle({version:1,stage:6,hero:'mage',seed:42,smith:true,healer:true}).g;
 const h=g.heroId;
 g.w.x[h]=0;g.w.y[h]=0;g.gold=220;
 const normal=pickQuickBuy(g,'arcane');
 const filter=(i:NonNullable<typeof normal>['item'])=>fitsStoryRole(i,'int');
 const option=pickQuickBuy(g,'arcane',true,filter);
 expect(option?.item.id).toBe('amulet_vigor');
 expect(option?.cost).toBe(220);
 expect(pickQuickBuy(g,'arcane')).toEqual(normal);
 expect(g.gold).toBe(220);
 expect(g.hero.items).not.toContain('amulet_vigor');
 expect(g.buy(option!.item.id,true)).toBe(true);
 expect(g.gold).toBe(0);
 expect(g.hero.items).toContain('amulet_vigor');
});

it.each([['mage','forge',220,'iron_ring','amulet_vigor'],['warrior','arcane',180,'tunic','dagger']] as const)
 ('uses the affordable role choice from the other shop for %s (%s)',(hero,shop,gold,normal,role)=>{
 const g=new FifthBattle({version:1,stage:6,hero,seed:42,smith:true,healer:true}).g;
 const h=g.heroId;g.w.x[h]=0;g.w.y[h]=0;g.gold=gold;
 const candidate=pickStoryCrossShop(g,shop)!;
 expect(candidate.item.id).toBe(role);
 expect(pickQuickBuy(g,candidate.shop)?.item.id).toBe(normal);
 expect(candidate.cost).toBe(gold);
 expect(g.buy(candidate.item.id,true)).toBe(true);
 expect(g.hero.items).toContain(role);
 expect(g.gold).toBe(0);
 expect(pickStoryCrossShop(g,shop)).toBeNull();
});

it('upgrades a worn item from either plaza shop without replacing a slot or using the backpack',()=>{
 const g=new FifthBattle({version:1,stage:6,hero:'mage',seed:42,smith:true,healer:true}).g;
 const h=g.heroId;g.w.x[h]=0;g.w.y[h]=0;g.gold=1e4;
 const blade=g.c.items.find(i=>i.shop==='forge'&&i.levels&&i.levels.upgradeCost[0]<g.gold)!;
 expect(blade).toBeTruthy();
 g.hero.items=['tunic','iron_helm','iron_ring','boots','dagger','leather_armor','amulet_vigor','chainmail',blade.id];
 const before=[...g.hero.items];
 const choice=pickStoryWornUpgrade(g,'arcane')!;
 expect(choice.kind).toBe('upgrade');
 expect(choice.consumed).toEqual([]);
 expect(g.buy(choice.item.id,true)).toBe(true);
 expect(g.hero.items).toEqual(before);
 expect(g.hero.itemLevels[choice.item.id]).toBe(2);
 expect(g.gold).toBe(1e4-choice.cost);
 g.w.x[h]=900;g.w.y[h]=900;
 expect(pickStoryWornUpgrade(g,'arcane')).toBeNull();
});
