import type {ItemDef} from '@lb/content';
import {BOOTS,ITEM_SLOTS,PACK_SLOTS,RETURN_SCROLL,MANA_DRAUGHT,MANA_BELT_MAX,heroStats,applyBoons,type Stats,type Game} from '@lb/core';
export type PurchaseBlock='maxed'|'unique'|'stack'|'supply'|'boots'|'slots';
export type PurchasePreview={cost:number|null;fee:number;missing:number;use:string[];equipped:number;packed:number;destination:'equipped'|'backpack'|'belt'|'upgrade'|'stack';block?:PurchaseBlock};
/** Read-only mirror of the inventory branches in Game.buy. Gold and distance
 * are still decided by the real purchase command; recipes use its exact plan. */
export function purchasePreview(g:Game,it:ItemDef,keep:readonly string[]=[]):PurchasePreview{
 const h=g.hero,owned=h.items.includes(it.id)||h.backpack.includes(it.id);
 const start={equipped:h.items.length,packed:h.backpack.length};
 const simple=(cost:number|null,destination:PurchasePreview['destination'],block?:PurchaseBlock):PurchasePreview=>({cost,fee:0,missing:0,use:[],...start,destination,...(block?{block}:{})});
 if(it.id===MANA_DRAUGHT&&g.manaBelt)return simple(it.price!,'belt',g.manaDraughtAllowance()===0?'supply':g.manaDraughts()>=MANA_BELT_MAX?'stack':undefined);
 if(it.id===RETURN_SCROLL&&g.scrollBelt)return simple(it.price!,'belt',g.returnScrolls()>=(it.stack??1)?'stack':undefined);
 if(it.levels&&owned){const lv=h.itemLevels[it.id]??1;return simple(lv<it.levels.max?it.levels.upgradeCost[lv-1]:null,'upgrade',lv>=it.levels.max?'maxed':undefined);}
 if(it.unique&&owned)return simple(g.itemPrice(it),'equipped','unique');
 if(it.consumable&&h.items.includes(it.id))return simple(it.price!,'stack',(h.stacks[it.id]??0)>=(it.stack??1)?'stack':undefined);
 const plan=it.recipe?g.recipePlan(it,keep):{cost:g.itemPrice(it),use:[] as string[]};
 const items=h.items.slice(),pack=h.backpack.slice();
 for(const part of plan.use){const i=items.indexOf(part);if(i>=0)items.splice(i,1);else{const p=pack.indexOf(part);if(p>=0)pack.splice(p,1);}}
 const toBackpack=!it.recipe&&!it.consumable&&h.items.length>=ITEM_SLOTS&&h.backpack.length<PACK_SLOTS;
 const destination=toBackpack?'backpack':'equipped';
 const block:PurchaseBlock|undefined=g.raidGear&&BOOTS.has(it.id)&&[...items,...pack].some(id=>BOOTS.has(id))?'boots':items.length>=ITEM_SLOTS&&!toBackpack?'slots':undefined;
 return {cost:plan.cost,fee:it.recipe?.cost??0,missing:it.recipe?plan.cost-it.recipe.cost:0,use:plan.use,equipped:block?start.equipped:items.length+(toBackpack?0:1),packed:block?start.packed:pack.length+(toBackpack?1:0),destination,...(block?{block}:{})};
}

/** Net equipped stats, including recipe consumption, caps, upgrade rank and reforges.
 * Pure preview only: neither gold, inventory nor game state is changed. */
export function purchaseStatDelta(g:Game,it:ItemDef,p:PurchasePreview):Partial<Stats>|null{
 if(p.block||p.cost===null||it.consumable||p.destination==='belt'||p.destination==='stack')return null;
 const h=g.hero,items=h.items.slice(),pack=h.backpack.slice(),itemLevels={...h.itemLevels};
 if(p.destination==='upgrade')itemLevels[it.id]=(itemLevels[it.id]??1)+1;
 else{
  for(const id of p.use){const i=items.indexOf(id);if(i>=0)items.splice(i,1);else{const j=pack.indexOf(id);if(j>=0)pack.splice(j,1);}if(!items.includes(id)&&!pack.includes(id))delete itemLevels[id];}
  if(g.tick>g.itemTradeThroughTick&&!items.includes(it.id)&&!pack.includes(it.id))delete itemLevels[it.id];
  (p.destination==='backpack'?pack:items).push(it.id);
 }
 const stats=(items:string[],itemLevels:typeof h.itemLevels)=>applyBoons(heroStats({...h,items,itemLevels},g.c,g.tick<=g.mobilityThroughTick),h.boons,g.c.stats.critCap);
 const before=stats(h.items,h.itemLevels),after=stats(items,itemLevels),delta:Partial<Stats>={};
 for(const k of Object.keys(before) as (keyof Stats)[]){const n=after[k]-before[k];if(Math.abs(n)>1e-7)delta[k]=n;}
 return delta;
}

/** The raw item bonuses at its current paid level, excluding family reforge
 * (shown separately), other items and the hero's aggregate stat caps. */
export function itemLevelMods(item:ItemDef,level:number):Record<string,number>{
 const mods:Record<string,number>={...item.mods};
 if(item.levels&&level>1)for(const [key,value] of Object.entries(item.levels.perLevel)){
   const upgrade=value*(level-1);
   mods[key]=(key==='critMultSet'||key==='splashRadius')?Math.max(mods[key]??0,upgrade):(mods[key]??0)+upgrade;
 }
 return mods;
}

/** Actual stat loss if the equipped slot were removed right now. Uses the
 * same engine formula as a real move to the backpack, including caps,
 * primary attributes, passive bonuses and overlapping reforge families. */
export function equippedItemContribution(g:Game,slot:number):Partial<Stats>|null{
 const h=g.hero,id=h.items[slot],it=id?g.item(id):undefined;
 if(!Number.isInteger(slot)||slot<0||!it||it.consumable)return null;
 const stats=(items:string[])=>applyBoons(heroStats({...h,items},g.c,g.tick<=g.mobilityThroughTick),h.boons,g.c.stats.critCap);
 const withGear=stats(h.items),without=stats(h.items.filter((_,i)=>i!==slot)),delta:Partial<Stats>={};
 for(const key of Object.keys(withGear) as (keyof Stats)[]){const n=withGear[key]-without[key];if(Math.abs(n)>1e-7)delta[key]=n;}
 return delta;
}
