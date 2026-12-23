import type {ItemDef} from '@lb/content';
import {BOOTS,ITEM_SLOTS,PACK_SLOTS,RETURN_SCROLL,MANA_DRAUGHT,MANA_BELT_MAX,type Game} from '@lb/core';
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
