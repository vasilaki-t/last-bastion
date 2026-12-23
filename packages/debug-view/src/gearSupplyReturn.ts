import {ITEM_SLOTS,type Game} from '@lb/core';
export type GearSupplyQuote={item:string;cost:number;kind:string};
type Choice=ReturnType<Game['expeditionGearPreview']>['choice'];
export function gearSupplySnapshot(choice:Choice):GearSupplyQuote|null{
 return choice?{item:choice.item.id,cost:choice.cost,kind:choice.kind}:null;
}
/** A stale price/item never triggers travel; neither a quote nor a click buys anything. */
export function gearSupplyMatches(choice:Choice,shown:GearSupplyQuote|null):boolean{
 return !!choice&&!!shown&&choice.item.id===shown.item&&choice.cost===shown.cost&&choice.kind===shown.kind;
}
export function gearSupplyScrollAvailable(g:Game,choice:Choice):boolean{
 return !!choice&&g.canReturnScroll()&&g.returnScrolls()>0;
}

/** A planned item can be in the pack rather than missing. Offer only a
 * genuine existing piece which can fit in an equipped slot, without sales. */
export function packedGearOffer(g:Game){
 if(!g.raidGear)return null;
 const planned=g.expeditionGearSlots().find(s=>s.packed>=0&&s.index<0);
 if(!planned)return null;
 const item=planned.path[planned.packed],slot=g.hero.backpack.indexOf(item.id);
 if(slot<0)return null;
 return {item,slot,available:g.hero.items.length<ITEM_SLOTS};
}
export function packedGearMatches(g:Game,item:string,slot:number){
 const q=packedGearOffer(g);return !!q&&q.available&&q.item.id===item&&q.slot===slot&&g.hero.backpack[slot]===item;
}
