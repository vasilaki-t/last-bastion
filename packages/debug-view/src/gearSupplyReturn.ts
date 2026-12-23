import type {Game} from '@lb/core';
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
