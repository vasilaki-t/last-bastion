import { expect, it } from 'vitest';
import { content } from '@lb/content';
import { bossGold, enemyCount, isElite, killGold, waveBonus } from '@lb/economy';
import { Game, ITEM_SLOTS } from '../src/index';
import { legacyContent } from '../../debug-view/src/save';

const addIncome = (g: Game, wave: number) => {
  const ec = g.c.economy, mult = g.chapter.goldMult ?? 1;
  // Income from a cleared wave at standard reward weight, with no interest, farm or early calls.
  g.gold += mult * (enemyCount(wave,ec)*killGold(wave,1,isElite(wave,ec),ec) + waveBonus(wave,ec) + bossGold(wave,ec));
};
for (const hero of Object.keys(content.heroes)) it(`${hero}: equips and upgrades a nine-item route through the five maps`, () => {
  let carry: ReturnType<Game['carryOut']> | undefined;
  let oldIds: string[] = [];
  for (let ch = 1; ch <= 5; ch++) {
    const g = new Game(71, hero, undefined, {chapter:ch, carry, difficulty:'normal'});
    const route = g.equipmentRoute(), ids = route.map(i => i.id);
    expect(new Set(ids).size).toBe(9);
    expect(route.every(i=>!i.consumable && (i.chapter ?? 1)<=ch)).toBe(true);
    expect(route.filter(i=>['boots','wind_boots','pilgrim_boots','tempest_boots'].includes(i.id))).toHaveLength(1);
    expect(route.filter(i=>(i.mods?.[g.hero.def.primary] ?? 0)>0).length).toBeGreaterThanOrEqual(2);
    const findStep = () => route.filter(i=>!g.hero.items.includes(i.id)).find(i => {
      const plan = g.recipePlan(i);
      return plan.cost<=g.gold && !plan.use.some(id=>ids.includes(id)) &&
        g.hero.items.length - plan.use.filter(id=>g.hero.items.includes(id)).length < ITEM_SLOTS;
    });
    // Accrue a bounded amount from the configured economy and execute real shop trades as each becomes affordable.
    for (let w=1; w<=30 && ids.some(id=>!g.hero.items.includes(id)); w++) {
      addIncome(g,w);
      for (let i = findStep(); i; i = findStep()) {
        const shop=g.c.map.shops.find(s=>s.id===i!.shop)!;
        g.w.x[g.heroId]=shop.x; g.w.y[g.heroId]=shop.y;
        const cost=g.recipePlan(i).cost, previous=g.gold;
        expect(g.buy(i.id), `${hero}/${ch} ${i.id}`).toBe(true);
        expect(previous-g.gold).toBe(cost);
        expect(g.hero.items.includes(i.id)).toBe(true);
      }
    }
    expect([...g.hero.items].sort(),`chapter ${ch}`).toEqual([...ids].sort());
    expect(g.hero.items).toHaveLength(9);
    expect(g.hero.backpack).toHaveLength(0);
    if (ch>1) expect(ids.filter(id=>!oldIds.includes(id)).length).toBeGreaterThanOrEqual(3);
    const levelTarget=route.find(i=>i.levels && (g.hero.itemLevels[i.id]??1)<i.levels.max && i.levels.upgradeCost[(g.hero.itemLevels[i.id]??1)-1]<=g.gold);
    if (levelTarget) {
      const shop=g.c.map.shops.find(s=>s.id===levelTarget.shop)!;
      g.w.x[g.heroId]=shop.x; g.w.y[g.heroId]=shop.y;
      const level=g.hero.itemLevels[levelTarget.id]??1, slots=[...g.hero.items], before=g.gold;
      expect(g.buy(levelTarget.id)).toBe(true);
      expect(g.hero.itemLevels[levelTarget.id]).toBe(level+1);
      expect(g.hero.items).toEqual(slots);
      expect(before-g.gold).toBe(levelTarget.levels!.upgradeCost[level-1]);
    }
    oldIds=ids; carry=g.carryOut();
  }
});


it('keeps nine plan goals even for a campaign from before the newer equipment was added',()=>{
 for(const hero of Object.keys(legacyContent.heroes))for(let chapter=1;chapter<=5;chapter++){
   const g=new Game(7,hero,legacyContent,{chapter,legacyBalance:true});
   expect(new Set(g.equipmentRoute().map(i=>i.id)).size,hero+' chapter '+chapter).toBe(9);
 }
});
