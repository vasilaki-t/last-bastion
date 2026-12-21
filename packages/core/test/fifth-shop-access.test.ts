import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {FifthBattle,FIFTH_TOTAL,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {Game} from '../src/game';
import {pickQuickBuy} from '../../debug-view/src/quickBuy';

const base:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:0,smith:true,healer:true};
it('preserves the nine legal equipment goals for every hero as story chapters revisit old maps',()=>{
  for(const hero of Object.keys(content.heroes)){
    let previous=0;
    for(let stage=0;stage<FIFTH_TOTAL;stage++){
      const g=new FifthBattle({...base,hero,stage}).g;
      expect(g.shopChapter,hero+' '+stage).toBeGreaterThanOrEqual(previous);
      const route=g.equipmentRoute();
      expect(new Set(route.map(i=>i.id)).size).toBe(9);
      expect(route.every(i=>(i.chapter??1)<=g.shopChapter)).toBe(true);
      previous=g.shopChapter;
    }
    expect(previous).toBe(5);
  }
});
it('can buy a chapter-five item and a later book in the final forest without changing non-story unlocks',()=>{
  const g=new FifthBattle({...base,stage:20}).g;
  expect(g.chapter.id).toBe(1);
  expect(g.shopChapter).toBe(5);
  const item=g.equipmentRoute().find(i=>i.chapter===5)!;
  expect(item).toBeDefined();
  const h=g.heroId,s=g.c.map.shops.find(s=>s.id===item.shop)!;
  g.w.x[h]=s.x;g.w.y[h]=s.y;
  g.gold=50e6;
  const cost=g.recipePlan(item).cost,before=g.gold;
  expect(g.buy(item.id)).toBe(true);
  expect(before-g.gold).toBe(cost);
  expect(g.hero.items).toContain(item.id);
  expect(() => pickQuickBuy(g,item.shop as 'forge'|'arcane')).not.toThrow();
  expect(g.books().some(b=>b.chapter>1)).toBe(true);
  const ordinary=new Game(42,'warrior',undefined,{chapter:1});
  expect(ordinary.buy(item.id,true)).toBe(false);
  expect(ordinary.books().every(b=>b.chapter<=1)).toBe(true);
});
