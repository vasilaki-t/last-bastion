import {expect,it} from 'vitest';
import {Game,BOOTS,EQUIPMENT_STYLES,ITEM_SLOTS} from '../src';
import {content} from '@lb/content';
import {pickLoadoutBuy} from '../../debug-view/src/quickBuy';
import {purchasePreview,purchaseStatDelta} from '../../debug-view/src/purchasePreview';
function build(hero:string,chapter:number,carry?:ReturnType<Game['carryOut']>){const g=new Game(1541,hero,undefined,{chapter,carry,difficulty:'normal',waves:50,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});g.gold=1e7;return g;}
for(const hero of Object.keys(content.heroes))it(hero+': all styles and five chapter goals complete using real deliberate quotes, even maxed prior items',()=>{
 for(const style of EQUIPMENT_STYLES)for(const upgraded of [false,true]){
  let carry:ReturnType<Game['carryOut']>|undefined;
  for(let ch=1;ch<=5;ch++){
   const g=build(hero,ch,carry);g.equipmentStyle=style;const route=g.equipmentRoute(),ids=route.map(x=>x.id),label=hero+'/'+style+'/'+ch+'/'+upgraded;
   expect(new Set(ids).size,label).toBe(9);expect(route.filter(i=>BOOTS.has(i.id))).toHaveLength(1);expect(route.filter(i=>(i.mods?.[g.hero.def.primary]??0)>0).length).toBeGreaterThanOrEqual(2);
   for(let k=0;k<12&&ids.some(id=>!g.hero.items.includes(id));k++){
    const q=pickLoadoutBuy(g,'forge')??pickLoadoutBuy(g,'arcane');expect(q,label).toBeTruthy();if(!q)break;
    const p=purchasePreview(g,q.item,q.keep),delta=purchaseStatDelta(g,q.item,p),before={...g.stats},gold=g.gold;expect(q.delta).toEqual(delta);expect(p.block).toBeUndefined();expect(p.use).toEqual(q.consumed);
    if(q.replacement){expect(q.consumed).toEqual([q.replacement.id]);expect(g.hero.items.includes(q.replacement.id)).toBe(true);expect(q.replacement.level).toBe(g.hero.itemLevels[q.replacement.id]??1);}
    expect(g.buy(q.item.id,true,q.keep),label).toBe(true);expect(gold-g.gold).toBe(q.cost);
    for(const [key,v] of Object.entries(q.delta))expect(g.stats[key as keyof typeof g.stats]-before[key as keyof typeof before]).toBeCloseTo(v!,6);
   }
   expect([...g.hero.items].sort(),label).toEqual([...ids].sort());expect(g.hero.items).toHaveLength(ITEM_SLOTS);expect(g.hero.backpack).toHaveLength(0);
   if(upgraded)for(const item of route.filter(x=>x.levels)){while((g.hero.itemLevels[item.id]??1)<item.levels!.max){const price=purchasePreview(g,item).cost,before=g.gold;expect(g.buy(item.id,true)).toBe(true);expect(before-g.gold).toBe(price);}const old=g.gold;expect(g.buy(item.id,true)).toBe(false);expect(g.gold).toBe(old);}
   carry=g.carryOut();
  }
 }
});
it('explicit paid/active successor warning and revalidation signature; auto gear remains conservative',()=>{
 const g=build('mage',1);for(const item of g.equipmentRoute()){expect(g.buy(item.id,true,g.equipmentRoute().map(x=>x.id))).toBe(true);}
 expect(g.buy('eternity_staff',true)).toBe(true);expect(g.buy('eternity_staff',true)).toBe(true);
 const next=build('mage',2,g.carryOut());const q=pickLoadoutBuy(next,'forge')!;expect(q.item.id).toBe('aurora_staff');expect(q.replacement).toEqual({id:'eternity_staff',level:3,activeChange:'lost'});expect(q.signature).toBe('eternity_staff@3');expect(q.delta.int).toBeGreaterThan(0);expect(q.delta.spellPower).toBeGreaterThan(0);
 next.push({t:'autoGear',config:{style:'balanced',reserve:0}});next.run(100);expect(next.hero.items.includes('eternity_staff')).toBe(true);
 const actual=pickLoadoutBuy(next,'forge')!;expect(actual.item.id).toBe('aurora_staff');expect(next.buy(actual.item.id,true,actual.keep)).toBe(true);expect(next.hero.items.includes('eternity_staff')).toBe(false);expect(next.hero.items).toHaveLength(9);
});
it('classic boots: same unique pair cannot be bought twice, effective movement is max pair, final authored recipe consumes both distinct ingredients',()=>{
 const g=build('warrior',1);expect(g.buy('wind_boots',true)).toBe(true);const speed=g.stats.moveSpeed,gold=g.gold;expect(g.buy('wind_boots',true)).toBe(false);expect(g.gold).toBe(gold);
 expect(g.buy('pilgrim_boots',true)).toBe(true);expect(g.stats.moveSpeed).toBe(speed);expect(g.hero.items.filter(id=>BOOTS.has(id))).toHaveLength(2);
 expect(g.buy('tempest_boots',true)).toBe(true);expect(g.hero.items.filter(id=>BOOTS.has(id))).toEqual(['tempest_boots']);expect(g.stats.moveSpeed).toBeGreaterThanOrEqual(speed);
});
