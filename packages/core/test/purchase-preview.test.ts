import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus,ITEM_SLOTS,PACK_SLOTS,heroStats,applyBoons,type Stats,type ExpeditionRun} from '../src';
import {purchasePreview,purchaseStatDelta,itemLevelMods,equippedItemContribution} from '../../debug-view/src/purchasePreview';
const exp:ExpeditionRun={id:'previewbuy01',bonus:[emptyBonus()],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:1};
const make=()=>{const g=new Game(42,'warrior',undefined,{difficulty:'normal',expedition:exp});g.gold=1e6;g.storyShopChapter=5;return g;};
it('preview matches actual purchase price, consumed parts and inventory for every accessible item',()=>{
 for(const raw of content.items){const g=make(),it=g.item(raw.id);if(!it||(it.chapter??1)>g.shopChapter||!g.atShop(it.shop,true))continue;const p=purchasePreview(g,it),before=g.gold;
  const ok=g.buy(it.id,true);expect(ok,it.id+' '+p.block+' '+JSON.stringify(g.events.at(-1))).toBe(!p.block&&p.cost!==null&&before>=p.cost);
  if(ok){expect(before-g.gold,it.id).toBe(p.cost);expect(g.hero.items.length).toBe(p.equipped);expect(g.hero.backpack.length).toBe(p.packed);}
 }
});
it('shows full recipe fee and missing costs, reuses owned parts, and prevents blocked slots and duplicate boots',()=>{
 const g=make(),r=g.item('reaper_blade')!;const preview=purchasePreview(g,r);
 expect(preview.cost).toBe(g.recipePlan(r).cost);expect(preview.fee).toBe(r.recipe!.cost);expect(preview.missing).toBe(preview.cost!-preview.fee);
 const part=r.recipe!.components[0];g.hero.items.push(part);const reused=purchasePreview(g,r);expect(reused.use).toContain(part);expect(reused.cost!).toBeLessThan(preview.cost!);const gold=g.gold;expect(g.buy(r.id,true)).toBe(true);expect(gold-g.gold).toBe(reused.cost);expect(g.hero.items.length).toBe(reused.equipped);
 const full=make();full.hero.items=Array(ITEM_SLOTS).fill('boots');full.hero.backpack=Array(PACK_SLOTS).fill('boots');const p=purchasePreview(full,r);expect(p.block).toBe('slots');expect(full.buy(r.id,true)).toBe(false);
 const second=make();second.hero.items=['boots'];expect(purchasePreview(second,second.item('boots')!).block).toBe('unique');expect(purchasePreview(second,second.item('wind_boots')!).block).not.toBe('unique');
});

it('manual item delta equals real equipped stats for all heroes, including crafting, rank upgrades and backpack',()=>{
 const actual=(g:Game)=>applyBoons(heroStats(g.hero,g.c,g.tick<=g.mobilityThroughTick),g.hero.boons,g.c.stats.critCap);
 for(const cls of Object.keys(content.heroes)){
  const g=new Game(42,cls,undefined,{difficulty:'normal',expedition:exp});g.gold=1e6;g.storyShopChapter=5;
  let checked=0;
  for(const id of ['boots','wind_boots','reaper_blade','swift_blade','mana_crystal','ring_regen','shield','battle_axe','reaper_blade']){
   const it=g.item(id);if(!it||!g.atShop(it.shop,true)||(it.chapter??1)>g.shopChapter)continue;
   const p=purchasePreview(g,it),before=actual(g),inventory=JSON.stringify(g.hero),money=g.gold,d=purchaseStatDelta(g,it,p);
   expect(JSON.stringify(g.hero)).toBe(inventory);expect(g.gold).toBe(money);
   if(!g.buy(id,true))continue;
   if(d){const after=actual(g);for(const k of Object.keys(before) as (keyof Stats)[])expect(d[k]??0,id+' '+cls+' '+k).toBeCloseTo(after[k]-before[k],7);checked++;}
  }
  expect(checked).toBeGreaterThan(1);
 }
 const full=make();full.hero.items=Array(ITEM_SLOTS).fill('boots');const item=full.c.items.find(it=>!it.recipe&&!it.consumable&&!full.hero.items.includes(it.id)&&full.atShop(it.shop,true))!;const p=purchasePreview(full,item);expect(p.destination).toBe('backpack');expect(purchaseStatDelta(full,item,p)).toEqual({});expect(full.buy(item.id,true)).toBe(true);
});

it('item inspection reports current paid levels rather than only base modifiers',()=>{
 const item=content.items.find(i=>i.id==='bloodthirst')!;
 expect(itemLevelMods(item,1)).toEqual(item.mods);
 expect(itemLevelMods(item,3)).toMatchObject({damage:45,lifesteal:0.26});
 expect(item.mods).toEqual({damage:25,lifesteal:0.18});
});

it('effective contribution matches real unequip stats across all hero classes, including caps and primary attributes',()=>{
 for(const cls of Object.keys(content.heroes)){
  const g=new Game(42,cls,undefined,{expedition:exp});g.gold=1e6;g.storyShopChapter=5;
  expect(g.buy('giant_belt',true)).toBe(true);expect(g.buy('bloodthirst',true)).toBe(true);
  expect(g.buy('bloodthirst',true)).toBe(true);
  const slot=g.hero.items.indexOf('giant_belt'),raw=JSON.stringify(g.hero),gold=g.gold,before={...g.stats},preview=equippedItemContribution(g,slot)!;
  expect(preview.str).toBeGreaterThan(0);expect(preview.hp).toBeGreaterThan(0);
  expect(JSON.stringify(g.hero)).toBe(raw);expect(g.gold).toBe(gold);
  expect(g.toBackpack(slot)).toBe(true);
  for(const key of Object.keys(before) as (keyof Stats)[])expect(preview[key]??0,cls+' '+key).toBeCloseTo(before[key]-g.stats[key],7);
 }
 const g=new Game(42,'warrior');g.hero.items=['boots','wind_boots'];g.syncHero(false);
 expect(equippedItemContribution(g,0)).toEqual({});
});
