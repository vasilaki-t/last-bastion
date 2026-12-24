import type {FlPoint} from '../../core/src/forgottenLands';
import {flGridDistance} from '../../core/src/forgottenRegionalCombat';
/** A map pin on a solid structure means approach, not walk through it or activate it.
 * Arbitrary blocked terrain never snaps, and all returned targets must have a real path. */
export function regionMapDestination(p:FlPoint,hero:FlPoint,walkable:(p:FlPoint)=>boolean,path:(p:FlPoint,range:number)=>FlPoint[],blockedMarker:FlPoint):FlPoint|null{
 if(walkable(p))return flGridDistance(hero,p)===0||path(p,0).length>0?p:null;
 if(flGridDistance(p,blockedMarker)!==0)return null;
 if(walkable(hero)&&flGridDistance(hero,p)<=1)return hero;
 const route=path(p,1),end=route[route.length-1];
 return end&&walkable(end)&&flGridDistance(end,p)===1?end:null;
}
