import {chapters, type ChapterDef} from '@lb/content';
import type {ContractTier} from './expeditionContracts';

/** Expedition route choices use real campaign geography, but never its late-game economy multipliers. */
export const EXPEDITION_ROUTES=[
 {id:'meadow',chapter:1,seals:0,xp:0},
 {id:'winter',chapter:2,seals:1,xp:20},
 {id:'ash',chapter:3,seals:3,xp:90},
 {id:'swamp',chapter:4,seals:5,xp:200},
 {id:'desert',chapter:5,seals:8,xp:370},
 {id:'sunken',chapter:6,seals:0,xp:0},
 {id:'crystal',chapter:7,seals:0,xp:0},
] as const;
export type ExpeditionRouteId=typeof EXPEDITION_ROUTES[number]['id'];
export type RouteRecords=Partial<Record<ExpeditionRouteId,ContractTier>>;
export function readExpeditionRoute(raw:unknown):ExpeditionRouteId|undefined {
 return EXPEDITION_ROUTES.find(r=>r.id===raw)?.id;
}
export function routeInfo(id:ExpeditionRouteId|undefined){
 return EXPEDITION_ROUTES.find(r=>r.id===id)??EXPEDITION_ROUTES[0];
}
export function expeditionRouteChapter(id:ExpeditionRouteId|undefined):ChapterDef {
 const base=chapters[0];
 if(id==='sunken')return {...base,map:'map6',name:'Затопленная крепость',theme:'swamp',mainBoss:chapters[3].mainBoss};
 if(id==='crystal')return {...base,map:'map7',name:'Хрустальный перевал',theme:'winter',mainBoss:'frost_titan'};
 const target=chapters.find(c=>c.id===routeInfo(id).chapter)??base;
 if(target===base)return base;
 // No later-chapter damage, HP, armor, gold, XP, shop tiers or wave offset.
 // Existing route hazards and herald make the expedition tactically distinct.
 return {...base,map:target.map,name:target.name,theme:target.theme,mainBoss:target.mainBoss,
   ...(target.onHit?{onHit:target.onHit}:{}),...(target.storm?{storm:target.storm}:{})};
}
export function routeUnlocked(id:ExpeditionRouteId,progress:{seals:number;xp:number;frontier?:boolean}){
 if(id==='sunken'||id==='crystal')return progress.frontier===true;
 const r=routeInfo(id);return progress.seals>=r.seals||progress.xp>=r.xp;
}
export function readRouteRecords(raw:unknown):RouteRecords {
 const out:RouteRecords={};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const r of EXPEDITION_ROUTES){const v=(raw as Record<string,unknown>)[r.id];if(v===1||v===2||v===3||v===4)out[r.id]=v;}
 return out;
}
