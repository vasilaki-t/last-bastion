import type {FlStat} from './forgottenLands';
export type FlStandardGear='vest'|'boots'|'ring';
export type FlLegendaryGear='emberMantle';
export const FL_LEGENDARY_GEAR={emberMantle:{name:'Плащ огненного дозора',en:'Ember Watch Mantle',bonuses:{armor:3,regen:2}}} as const;
export function flIsStandardGear(id:unknown):id is FlStandardGear{return id==='vest'||id==='boots'||id==='ring';}
/** The legendary item is valid exactly iff the canonical final Demon claim authorizes it. */
export function flLegendaryGearValid(gear:unknown,claimed:boolean):gear is (FlStandardGear|FlLegendaryGear)[]{
 return Array.isArray(gear)&&gear.length<=(claimed===true?4:3)&&new Set(gear).size===gear.length&&gear.every(k=>flIsStandardGear(k)||k==='emberMantle')&&gear.includes('emberMantle')===(claimed===true);
}
export function flLegendaryGearBonus(gear:readonly (FlStandardGear|FlLegendaryGear)[],stat:FlStat){
 return gear.includes('emberMantle')?(stat==='armor'?FL_LEGENDARY_GEAR.emberMantle.bonuses.armor:stat==='regen'?FL_LEGENDARY_GEAR.emberMantle.bonuses.regen:0):0;
}
/** Caller must supply canonical final mission proof before this atomic append; never a shop. */
export function flClaimEmberMantle(gear:(FlStandardGear|FlLegendaryGear)[],finalProof:boolean){
 if(finalProof!==true||!flLegendaryGearValid(gear,false))return false;gear.push('emberMantle');return true;
}
