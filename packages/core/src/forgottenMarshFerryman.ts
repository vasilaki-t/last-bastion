import {CURSED_MARSH_MAP as map,type CursedMarshGate,type CursedMarshObjectId} from './forgottenCursedMarshMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type MarshFerrymanStage=0|1|2|3;
type State={completed:boolean;ferryman:MarshFerrymanStage;hero:FlPoint};
type Hero={gold:number;xp:number;crystals:number};
export const MARSH_FERRY_REWARD={gold:35,xp:25,crystals:2} as const;
export const MARSH_FERRY_STEPS=[
 {id:'marsh:village',ru:'Осмотреть старую деревню',en:'Search the old hamlet',doneRu:'На дощечке нарисован берег к западу от деревни. Найди причальный знак.',doneEn:'A board shows the shore west of the hamlet. Find the mooring sign.'},
 {id:'marsh:ferryMooring',ru:'Найти причальный знак на западном берегу',en:'Find the mooring sign on the west shore',doneRu:'Под знаком вырезана стрелка к юго-западу. Там спрятан тайник паромщика.',doneEn:'An arrow under the sign points southwest. The ferryman hid something there.'},
 {id:'marsh:ferryCache',ru:'Найти тайник на тихом берегу',en:'Find the cache on the quiet shore',doneRu:'Ты сохранил память о старом паромщике. Тайник открыт, награда получена.',doneEn:'The old ferryman is remembered. Cache opened and reward received.'}
] as const satisfies readonly {id:CursedMarshObjectId;ru:string;en:string;doneRu:string;doneEn:string}[];
export function flMarshFerrymanValid(value:unknown,completed:boolean):value is MarshFerrymanStage{return Number.isInteger(value)&&Number(value)>=0&&Number(value)<=3&&(completed||value===0);}
export function flMarshFerrymanGoal(s:State){return s.completed&&flMarshFerrymanValid(s.ferryman,true)&&s.ferryman<3?MARSH_FERRY_STEPS[s.ferryman as 0|1|2]:null;}
export function flMarshFerrySite(id:CursedMarshObjectId){return map.optionalSites.find(o=>o.id===id);}
export function flMarshFerrymanNear(s:State,id:CursedMarshObjectId,gates:ReadonlySet<CursedMarshGate>){const goal=flMarshFerrymanGoal(s),p=goal?.id===id?[...map.sites,...map.optionalSites].find(o=>o.id===id)?.p:undefined;return !!p&&map.walkable(s.hero,gates)&&map.walkable(p,gates)&&flGridDistance(s.hero,p)<=(s.ferryman===0?1:0);}
export function flMarshFerrymanInteract(s:State,h:Hero,id:CursedMarshObjectId,gates:ReadonlySet<CursedMarshGate>){if(!flMarshFerrymanNear(s,id,gates))return false;s.ferryman=(s.ferryman+1) as MarshFerrymanStage;if(s.ferryman===3){h.gold+=MARSH_FERRY_REWARD.gold;h.xp+=MARSH_FERRY_REWARD.xp;h.crystals+=MARSH_FERRY_REWARD.crystals;}return true;}
