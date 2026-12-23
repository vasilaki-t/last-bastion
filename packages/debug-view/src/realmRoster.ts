import {content,type StatKey} from '@lb/content';
import {EXPEDITION_ROUTES} from '@lb/core';
import {heroBuild,points,freePoints,ASCENT,type ExpeditionProfile} from './expeditionProfile';

export type RosterFilter='all'|StatKey|'experienced'|'new';
export const ROSTER_FILTERS:readonly RosterFilter[]=['all','str','agi','int','experienced','new'];
export function realmRoster(profile:ExpeditionProfile,filter:RosterFilter='all',sort:'roster'|'progress'='roster'){
 const rows=Object.entries(content.heroes).map(([id,hero])=>{
  const p=heroBuild(profile,id);
  return {id,name:hero.name,primary:hero.primary,xp:p.xp,rank:points(p.xp),unspent:freePoints(p),next:ASCENT[points(p.xp)]??null,regions:EXPEDITION_ROUTES.filter(r=>!!p.routes?.[r.id]).length,experienced:p.xp>0||Object.keys(p.routes??{}).length>0};
 });
 const selected=rows.filter(r=>filter==='all'||filter==='experienced'&&r.experienced||filter==='new'&&!r.experienced||filter===r.primary);
 return sort==='progress'?selected.sort((a,b)=>b.xp-a.xp||b.regions-a.regions):selected;
}
