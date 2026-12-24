import {flGridCombatReach,flGridPath,type FlCombatGrid,type FlGridPoint} from './forgottenRegionalCombat';

/** Pure map-bound constructor for a later region. No map creation, unlock or story action. */
export type FlLandmarkSource<G extends string>={id:string;p:FlGridPoint;name:string;en:string;gate?:G};
export type FlLandmarkMap<G extends string>={id:string;width:number;height:number;home:FlGridPoint;sites:readonly FlLandmarkSource<G>[];walkable:(p:FlGridPoint,gates:ReadonlySet<G>)=>boolean};
export type FlLandmarkLore={sourceId:string;ru:string;descEn:string};
export type FlRegionLandmark<R extends string,G extends string>={id:`${R}:landmark:${string}`;sourceId:string;p:FlGridPoint;name:string;en:string;gate?:G;ru:string;descEn:string};
function grid<G extends string>(map:FlLandmarkMap<G>,gates:ReadonlySet<G>):FlCombatGrid{return {width:map.width,height:map.height,walkable:p=>map.walkable(p,gates)};}

/**
 * Every declared lore card must bind to exactly one actual map site.
 * Ungated sites must be reachable with all gates closed. Gated sites are checked
 * with exactly their own declared gate, not an unrelated later gate.
 * Invalid geometry or a stale source ID fails early rather than drawing a fake destination.
 */
export function createFlRegionLandmarkCatalog<R extends string,G extends string>(region:R,map:FlLandmarkMap<G>,lore:readonly FlLandmarkLore[],knownGates:readonly G[]):readonly FlRegionLandmark<R,G>[] {
 if(map.id!==region||!Number.isInteger(map.width)||!Number.isInteger(map.height)||map.width<3||map.height<3||new Set(knownGates).size!==knownGates.length)throw Error('Invalid landmark map identity');
 const result:FlRegionLandmark<R,G>[]=[],sourceIds=new Set<string>();
 for(const entry of lore){
  if(!entry.sourceId.startsWith(region+':')||sourceIds.has(entry.sourceId))throw Error('Duplicate or foreign landmark source '+entry.sourceId);
  const matches=map.sites.filter(s=>s.id===entry.sourceId);if(matches.length!==1)throw Error('Missing or ambiguous landmark source '+entry.sourceId);
  const s=matches[0],local=s.id.slice(region.length+1);
  if(!local||!entry.ru.trim()||!entry.descEn.trim()||!s.name.trim()||!s.en.trim())throw Error('Incomplete landmark '+s.id);
  if(s.gate!==undefined&&!knownGates.includes(s.gate))throw Error('Unknown landmark gate '+s.gate);
  const gates=new Set<G>(s.gate===undefined?[]:[s.gate]),g=grid(map,gates);
  const inside=(p:FlGridPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<map.width&&p.y<map.height;
  if(!inside(s.p)||!inside(map.home)||!g.walkable(map.home)||!g.walkable(s.p)||
    (map.home.x!==s.p.x||map.home.y!==s.p.y)&&!flGridPath(g,map.home,s.p).length)throw Error('Unreachable landmark '+s.id);
  sourceIds.add(s.id);
  result.push({id:(region+':landmark:'+local) as FlRegionLandmark<R,G>['id'],sourceId:s.id,p:{...s.p},name:s.name,en:s.en,...(s.gate===undefined?{}:{gate:s.gate}),ru:entry.ru,descEn:entry.descEn});
 }
 return Object.freeze(result.map(r=>Object.freeze({...r,p:Object.freeze(r.p)})));
}

export function discoverFlRegionLandmarks<R extends string,G extends string>(map:FlLandmarkMap<G>,catalog:readonly FlRegionLandmark<R,G>[],known:readonly FlRegionLandmark<R,G>['id'][],hero:FlGridPoint,gates:ReadonlySet<G>){
 const g=grid(map,gates);
 return [...known,...catalog.filter(l=>!known.includes(l.id)&&(!l.gate||gates.has(l.gate))&&flGridCombatReach(g,hero,l.p,2)).map(l=>l.id)];
}
export function validateFlRegionLandmarks<R extends string,G extends string>(catalog:readonly FlRegionLandmark<R,G>[],value:unknown,gates:ReadonlySet<G>):value is FlRegionLandmark<R,G>['id'][]{
 return Array.isArray(value)&&value.length<=catalog.length&&new Set(value).size===value.length&&value.every(id=>typeof id==='string'&&catalog.some(l=>l.id===id&&(!l.gate||gates.has(l.gate))));
}
export function flRegionBadgeEarned<R extends string,G extends string>(catalog:readonly FlRegionLandmark<R,G>[],known:readonly FlRegionLandmark<R,G>['id'][],required:readonly FlRegionLandmark<R,G>['id'][]){
 return required.length>0&&new Set(required).size===required.length&&required.every(id=>catalog.some(l=>l.id===id)&&known.includes(id));
}
