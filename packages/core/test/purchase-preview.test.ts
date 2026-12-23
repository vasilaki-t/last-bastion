import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {Game,emptyBonus,ITEM_SLOTS,PACK_SLOTS,type ExpeditionRun} from '../src';
import {purchasePreview} from '../../debug-view/src/purchasePreview';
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
