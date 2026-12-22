import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {bossGold,enemyCount,isElite,killGold,waveBonus} from '@lb/economy';
import {Game,ITEM_SLOTS,EQUIPMENT_STYLES,chapterEquipment,newHero,heroStats,type EquipmentStyle} from '../src/index';
import {emptyExpedition,changeEquipmentStyle,heroBuild,parseExpedition,mergeExpedition,awardExpedition} from '../../debug-view/src/expeditionProfile';
import {pickLoadoutBuy,pickQuickBuy} from '../../debug-view/src/quickBuy';
const statsFor=(hero:string,ch:number,style:EquipmentStyle)=>{
 const h=newHero(content.heroes[hero],content,false),route=chapterEquipment(content.items,hero,ch,style);h.items=route.map(i=>i.id);
 const s=heroStats(h),utility=route.filter(i=>i.active?.effects?.some(e=>['slow_area','heal_self','heal_bastion','stealth','invulnerable','stun_area'].includes(e.type))).length;
 return {route,s,assault:h.def.primary==='int'?s.spellPower/Math.max(.15,1-s.cdr):s.damage*(1+s.attackSpeed)/Math.max(.1,s.interval)*(1+s.crit*(s.critMult-1)),
 guardian:s.hp*(1+s.armor*.025)+s.hpRegen*15+s.bastionArmorAura*75+(s.lifesteal+s.spellVamp)*300+utility*s.hp*.045};
};
for(const hero of Object.keys(content.heroes))it(`${hero}: both distinct loadouts stay valid, differentiated and affordable through all five chapters`,()=>{
 let routes=new Map<EquipmentStyle,ReturnType<Game['carryOut']>>();
 for(let ch=1;ch<=5;ch++){
  const [base,assault,guardian]=EQUIPMENT_STYLES.map(style=>statsFor(hero,ch,style));
  expect(assault.assault,`${hero}/${ch} assault`).toBeGreaterThan(base.assault);
  expect(guardian.guardian,`${hero}/${ch} guardian`).toBeGreaterThan(base.guardian);
  expect(assault.guardian).toBeLessThan(base.guardian);expect(guardian.assault).toBeLessThan(base.assault);
  for(const style of ['assault','guardian'] as const){
   const g=new Game(71,hero,undefined,{chapter:ch,carry:routes.get(style),difficulty:'normal'});g.equipmentStyle=style;
   const route=g.equipmentRoute(),ids=route.map(i=>i.id);expect(new Set(ids).size).toBe(9);expect(route.every(i=>!i.consumable&&(i.chapter??1)<=ch)).toBe(true);
   expect(route.filter(i=>['boots','wind_boots','pilgrim_boots','tempest_boots'].includes(i.id))).toHaveLength(1);
   expect(route.filter(i=>(i.mods?.[g.hero.def.primary]??0)>0).length).toBeGreaterThanOrEqual(2);
   expect(ids).not.toEqual(base.route.map(i=>i.id));
   const next=()=>route.filter(i=>!g.hero.items.includes(i.id)).find(i=>{
    const plan=g.recipePlan(i,ids);return plan.cost<=g.gold&&g.hero.items.length-plan.use.filter(id=>g.hero.items.includes(id)).length<ITEM_SLOTS;
   });
   for(let w=1;w<=30&&ids.some(id=>!g.hero.items.includes(id));w++){
    const ec=g.c.economy;g.gold+=(g.chapter.goldMult??1)*(enemyCount(w,ec)*killGold(w,1,isElite(w,ec),ec)+waveBonus(w,ec)+bossGold(w,ec));
    for(let i=next();i;i=next()){
     const shop=g.c.map.shops.find(s=>s.id===i!.shop)!;g.w.x[g.heroId]=shop.x;g.w.y[g.heroId]=shop.y;
     const before=g.gold,cost=g.recipePlan(i,ids).cost;expect(g.buy(i.id,false,ids),`${hero} ${style} ${ch} ${i.id}`).toBe(true);expect(before-g.gold).toBe(cost);
    }
   }
   expect([...g.hero.items].sort(),`${hero} ${style} chapter ${ch}`).toEqual([...ids].sort());
   expect(g.hero.backpack).toHaveLength(0);routes.set(style,g.carryOut());
  }
 }
});
it('recipe protection charges for a fresh component and replays identically, regardless of displayed style',()=>{
 const pair=[new Game(22,'mage'),new Game(22,'mage')],item='eternity_staff';
 pair[0].equipmentStyle='assault';pair[1].equipmentStyle='guardian';
 for(const g of pair){
  const shop=g.c.map.shops.find(s=>s.id==='arcane')!,h=g.heroId;g.w.x[h]=shop.x;g.w.y[h]=shop.y;g.gold=10000;
  expect(g.buy('storm_staff')).toBe(true);
  const protectedCost=g.recipePlan(g.item(item)!,['storm_staff']).cost;
  expect(protectedCost).toBeGreaterThan(g.recipePlan(g.item(item)!).cost);
  const before=g.gold;g.push({t:'buy',item,keep:['storm_staff']});g.step();
  expect(g.hero.items).toContain('storm_staff');expect(g.hero.items).toContain(item);expect(before-g.gold).toBe(protectedCost);
 }
 expect(pair[0].stateHash()).toBe(pair[1].stateHash());
});
it('only changes a local preference, preserves experience, independent hero styles and backup compatibility',()=>{
 let p=awardExpedition(emptyExpedition(),'warrior','loadout01',5,false).profile;
 p=changeEquipmentStyle(p,'warrior','guardian');p=changeEquipmentStyle(p,'mage','assault');
 expect(heroBuild(p,'warrior').xp).toBe(20);expect(heroBuild(p,'mage').xp).toBe(0);
 const read=parseExpedition(JSON.stringify(p))!;expect(heroBuild(read,'mage').style).toBe('assault');
 const imported=mergeExpedition(emptyExpedition(),read);expect(heroBuild(imported,'warrior').style).toBe('guardian');
 expect(heroBuild(mergeExpedition(changeEquipmentStyle(p,'warrior','balanced'),read),'warrior').style).toBe('balanced');
});
it('set purchase offers a concrete goal and keeps all equipped items upon style changes',()=>{
 const g=new Game(22,'mage');g.equipmentStyle='assault';g.gold=12000;const s=g.c.map.shops.find(x=>x.id==='forge')!,h=g.heroId;g.w.x[h]=s.x;g.w.y[h]=s.y;
 const pick=pickLoadoutBuy(g,'forge')!;expect(pick).toBeTruthy();expect(g.equipmentRoute().some(i=>i.id===pick.item.id)).toBe(true);
 expect(g.buy(pick.item.id,true,pick.keep)).toBe(true);const ids=[...g.hero.items],gold=g.gold;
 const choice=pickQuickBuy(g,'forge',true);if(choice)expect(choice.keep).toEqual(g.equipmentRoute().map(i=>i.id));
 g.equipmentStyle='guardian';expect(g.hero.items).toEqual(ids);expect(g.gold).toBe(gold);
});
