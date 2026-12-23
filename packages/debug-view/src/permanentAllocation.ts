import {content,type StatKey} from '@lb/content';
import {EXPEDITION_STAT_CAP,STAT_KEYS,type EquipmentStyle} from '@lb/core';
import {changeStat,freePoints,heroBuild,type ExpeditionProfile} from './expeditionProfile';
/** Reversible preparation only: never reset a manual allocation or invent points. */
export function planPermanentStats(profile:ExpeditionProfile,id:string,style:EquipmentStyle=heroBuild(profile,id).style??'balanced'){
 const delta={str:0,agi:0,int:0};if(!Object.hasOwn(content.heroes,id))return {profile,delta};
 const primary=content.heroes[id].primary,secondary:StatKey=primary==='str'?'agi':'str',third=STAT_KEYS.find(k=>k!==primary&&k!==secondary)!;
 const path:[StatKey,number][]=style==='assault'?[[primary,6],[secondary,6],[third,6]]:style==='guardian'?[[secondary==='str'?'str':primary,6],[primary,6],[secondary,6],[third,6]]:[[primary,3],[secondary,3],[primary,6],[secondary,6],[third,6]];
 let result=profile;
 for(const [key,target] of path)while(freePoints(heroBuild(result,id))>0&&heroBuild(result,id).bonus[key]<Math.min(target,EXPEDITION_STAT_CAP)){
  const next=changeStat(result,id,key);if(next===result)break;delta[key]++;result=next;
 }
 return {profile:result,delta};
}
