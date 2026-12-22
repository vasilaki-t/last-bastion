import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {bossGold,enemyCount,isElite,killGold,waveBonus} from '@lb/economy';
import {Game,EQUIPMENT_STYLES,ITEM_SLOTS,reforgeRank,reforgeFamily,reforgeInvestment,heroStats} from '../src/index';
const place=(g:Game,id:string)=>{const s=g.c.map.shops.find(s=>s.id===g.item(id)!.shop)!;g.w.x[g.heroId]=s.x;g.w.y[g.heroId]=s.y;};
function equip(g:Game,id:string,keep:string[]=[]){place(g,id);expect(g.buy(id,false,keep)).toBe(true);}
it('explicit reforge pays once, only equipped composite items, shop and chapter cap enforced',()=>{
 const g=new Game(22,'warrior'),id='tempest_boots';g.gold=10000;equip(g,id);
 const before=g.stats,coins=g.gold,slots=[...g.hero.items],cost=g.reforgeInfo(id)!.cost!;
 g.w.x[g.heroId]=60;g.w.y[g.heroId]=60;expect(g.reforge(id)).toBe(false);expect(g.gold).toBe(coins);
 place(g,id);expect(g.reforge(id)).toBe(true);expect(coins-g.gold).toBe(cost);expect(g.hero.items).toEqual(slots);
 expect(g.stats.agi).toBeGreaterThan(before.agi);expect(g.stats.moveSpeed).toBe(before.moveSpeed);expect(g.reforgeInfo(id)?.rank).toBe(1);
 const after=g.gold;expect(g.reforge(id)).toBe(false);expect(g.gold).toBe(after);
 expect(g.toBackpack(0)).toBe(true);expect(g.reforge(id)).toBe(false);
 expect(g.stats.agi).toBeLessThan(before.agi);
 expect(g.fromBackpack(0)).toBe(true);expect(g.reforgeInfo(id)?.rank).toBe(1);
});
it('chapter upgrade carries family rank, cannot double-count duplicate item, selling last family refunds only once',()=>{
 const a=new Game(22,'warrior');a.gold=100000;equip(a,'storm_herald');expect(a.reforge('storm_herald')).toBe(true);
 const b=new Game(22,'warrior',undefined,{chapter:2,carry:a.carryOut()});b.gold=100000;equip(b,'frost_blade');
 expect(b.hero.items).toEqual(['frost_blade']);expect(reforgeFamily(b.c.items,'frost_blade')).toBe('storm_herald');
 expect(b.reforgeInfo('frost_blade')?.rank).toBe(1);expect(b.reforge('frost_blade')).toBe(true);
 const s=b.stats,rank=b.reforgeInfo('frost_blade')!.rank;expect(rank).toBe(2);
 // Same family ranks are shared; if duplicate gear exists only the highest equipped tier receives it.
 b.hero.items.push('storm_herald');b.syncHero(false);
 const without=heroStats({...b.hero,reforges:undefined},b.c),withOne=heroStats(b.hero,b.c);
 expect(withOne.damage-without.damage).toBeCloseTo((b.item('frost_blade')!.mods!.damage??0)*.1);
 const investment=reforgeInvestment(b.c.items,'frost_blade',rank),first=b.sellPrice(1),gold=b.gold;
 expect(first).toBe(Math.floor(b.itemValue(b.item('storm_herald')!)*.5));
 expect(b.sell(1,true)).toBe(true);expect(b.gold-gold).toBe(first);expect(b.reforgeInfo('frost_blade')?.rank).toBe(2);
 expect(b.stats.damage).toBeCloseTo(s.damage);
 const last=b.sellPrice(0);expect(last).toBe(Math.floor((b.itemValue(b.item('frost_blade')!)+investment)*.5));
 expect(b.sell(0,true)).toBe(true);expect(reforgeRank(b.c.items,b.hero.reforges,'frost_blade')).toBe(0);
});
it('reforge protects an unrelated ingredient automatically; recipe price covers a new one',()=>{
 const g=new Game(22,'mage');g.gold=10000;equip(g,'storm_staff');expect(g.reforge('storm_staff')).toBe(true);
 const plan=g.recipePlan(g.item('eternity_staff')!);expect(plan.use).not.toContain('storm_staff');
 const before=g.gold;equip(g,'eternity_staff');expect(before-g.gold).toBe(plan.cost);
 expect(g.hero.items).toEqual(['storm_staff','eternity_staff']);expect(g.reforgeInfo('storm_staff')?.rank).toBe(1);
 expect(g.reforgeInfo('eternity_staff')?.rank).toBe(0);
});
it('same command replay yields same rank, gold, health and attack; old carry with no ranks is unchanged',()=>{
 const pair=[new Game(42,'mage'),new Game(42,'mage')];
 for(const g of pair){g.gold=10000;equip(g,'storm_staff');g.push({t:'reforge',item:'storm_staff'});g.step();}
 expect(pair[0].stateHash()).toBe(pair[1].stateHash());expect(pair[0].stats).toEqual(pair[1].stats);expect(pair[0].hero.reforges).toEqual(pair[1].hero.reforges);
 const old=new Game(22,'mage');expect(heroStats(old.hero,old.c)).toEqual(heroStats({...old.hero,reforges:{}},old.c));
});
for(const hero of Object.keys(content.heroes))it(`${hero}: every single slot of all three sets can gain a rank each chapter with real prices`,()=>{
 for(const style of EQUIPMENT_STYLES){
  let carry:ReturnType<Game['carryOut']>|undefined;
  for(let ch=1;ch<=5;ch++){
   const g=new Game(71,hero,undefined,{chapter:ch,carry,difficulty:'normal'});g.equipmentStyle=style;
   const ids=g.equipmentRoute().map(i=>i.id);expect(new Set(ids).size).toBe(9);
   const pending=()=>ids.filter(id=>!g.hero.items.includes(id)).find(id=>{
    const plan=g.recipePlan(g.item(id)!,ids);
    return plan.cost<=g.gold&&g.hero.items.length-plan.use.filter(x=>g.hero.items.includes(x)).length<ITEM_SLOTS;
   });
   // Normal configured wave reward budget (no farm or injected income).
   for(let wave=1;wave<=30;wave++){
    const ec=g.c.economy;g.gold+=(g.chapter.goldMult??1)*(enemyCount(wave,ec)*killGold(wave,1,isElite(wave,ec),ec)+waveBonus(wave,ec)+bossGold(wave,ec));
    for(let id=pending();id;id=pending())equip(g,id,ids);
    if(ids.every(id=>g.hero.items.includes(id)))for(const id of ids){
      const r=g.reforgeInfo(id)!;expect(r).toBeTruthy();
      if(r.cost!==null&&g.gold>=r.cost){place(g,id);const before=g.gold;expect(g.reforge(id)).toBe(true);expect(before-g.gold).toBe(r.cost);}
    }
    if(ids.every(id=>g.hero.items.includes(id)&&g.reforgeInfo(id)?.rank===ch))break;
   }
   expect([...g.hero.items].sort(),`${hero} ${style} ch${ch} equipment`).toEqual([...ids].sort());
   expect(ids.map(id=>g.reforgeInfo(id)?.rank),`${hero} ${style} ch${ch} ranks`).toEqual(Array(9).fill(ch));
   expect(g.hero.backpack).toHaveLength(0);carry=g.carryOut();
  }
 }
});
it('co-op commands affect only the purchasing player and replay deterministically',()=>{
 const pair=[new Game(71,'warrior',undefined,{coop:['warrior','mage']}),new Game(71,'warrior',undefined,{coop:['warrior','mage']})];
 for(const g of pair){
   g.view(0);g.gold=10000;equip(g,'storm_herald');
   g.view(1);g.gold=10000;equip(g,'storm_staff');g.view(0);
   g.push({t:'reforge',item:'storm_staff',p:1});g.step();
   g.view(0);expect(g.reforgeInfo('storm_herald')?.rank).toBe(0);
   g.view(1);expect(g.reforgeInfo('storm_staff')?.rank).toBe(1);g.view(0);
 }
 expect(pair[0].stateHash()).toBe(pair[1].stateHash());
});
