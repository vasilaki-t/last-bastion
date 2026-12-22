import type {ItemDef,ItemMods} from '@lb/content';

/** A reforging rank is bound to a chapter-upgrade family, never a slot or a consumable. */
export const REFORGE_MAX=5;
export type ReforgeRanks=Partial<Record<string,number>>;
const COST_MULT=[.25,2,8,32,120] as const;
const FAMILY_CACHE=new WeakMap<readonly ItemDef[],Map<string,string>>();
export function reforgeFamily(items:readonly ItemDef[],id:string):string{
 let map=FAMILY_CACHE.get(items);
 if(!map){
  const parent=new Map(items.filter(i=>(i.chapter??1)>1&&i.recipe?.components.length===1).map(i=>[i.id,i.recipe!.components[0]]));
  map=new Map();for(const i of items){let root=i.id;const seen=new Set<string>();while(parent.has(root)&&!seen.has(root)){seen.add(root);root=parent.get(root)!;}map.set(i.id,root);}
  FAMILY_CACHE.set(items,map);
 }
 return map.get(id)??id;
}
export function reforgeEligible(item:ItemDef|undefined):item is ItemDef{
 return !!item&&!item.consumable&&(item.tier??1)>=2&&Object.keys(reforgeMods(item,1)).length>0;
}
export function reforgeRank(items:readonly ItemDef[],ranks:ReforgeRanks|undefined,id:string):number{
 const family=reforgeFamily(items,id),n=ranks&&Object.hasOwn(ranks,family)?ranks[family]:0;
 return Number.isInteger(n)&&n!>=0&&n!<=REFORGE_MAX?n!:0;
}
export const reforgeCap=(chapter:number)=>Math.max(0,Math.min(REFORGE_MAX,Math.floor(chapter)));
/** Only existing uncapped base stats are enhanced. Five ranks = +25% of those original item mods.
 * Speed from a boot is still subject to the game's best-pair rule; no new damage/crit/CDR multipliers. */
export function reforgeMods(item:ItemDef,rank:number):ItemMods{
 const out:ItemMods={};if(rank<=0||!item.mods)return out;
 for(const key of ['str','agi','int','damage','armor','hpRegen','manaRegen','spellPower','bastionArmorAura'] as const){
  const n=item.mods[key]??0;if(n>0)out[key]=Math.round(n*Math.min(REFORGE_MAX,rank)*.05*10000)/10000;
 }
 return out;
}
export function reforgeCost(items:readonly ItemDef[],id:string,nextRank:number):number|null{
 if(!Number.isInteger(nextRank)||nextRank<1||nextRank>REFORGE_MAX)return null;
 const byId=new Map(items.map(i=>[i.id,i])),root=byId.get(reforgeFamily(items,id));if(!reforgeEligible(root))return null;
 const value=(it:ItemDef):number=>it.recipe?it.recipe.cost+it.recipe.components.reduce((n,x)=>n+value(byId.get(x)!),0):it.price??0;
 return Math.max(100,Math.ceil(value(root)*COST_MULT[nextRank-1]/10)*10);
}
export function reforgeInvestment(items:readonly ItemDef[],id:string,rank:number){
 let sum=0;for(let i=1;i<=Math.min(rank,REFORGE_MAX);i++)sum+=reforgeCost(items,id,i)??0;return sum;
}
