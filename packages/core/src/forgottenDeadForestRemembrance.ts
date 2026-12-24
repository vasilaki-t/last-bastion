import {DEAD_FOREST_MAP,type DeadForestGate,type DeadForestObjectId} from './forgottenDeadForestMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
/** A post-liberation memorial, independent of story claims, contract book and landmark discovery. */
export type DfRemembranceStage=0|1|2|3|4;
type State={completed:boolean;remembrance:DfRemembranceStage;hero:FlPoint};
type Hero={gold:number;xp:number;crystals:number};
export const DF_REMEMBRANCE_REWARD={gold:45,xp:30,crystals:2} as const;
export const DF_REMEMBRANCE_STEPS=[
 {id:'deadforest:keeper',ru:'Узнать о пропавших лесорубах',en:'Ask about the missing foresters',doneRu:'Хранитель просит сохранить имена тех, кто не вернулся из леса.',doneEn:'The Keeper asks you to preserve the names of those who never came home.'},
 {id:'deadforest:shrine',ru:'Прочесть имена на пепельном святилище',en:'Read the names at the ash shrine',doneRu:'На камне сохранились первые имена. Остальные ищи в руинах рощи.',doneEn:'The stone preserves the first names. Look for the others at the grove ruins.'},
 {id:'deadforest:ruin',ru:'Сверить уцелевшие имена в руинах рощи',en:'Recover surviving names at the grove ruins',doneRu:'Имена восстановлены. Верни список Хранителю.',doneEn:'The names are restored. Bring the record back to the Keeper.'},
 {id:'deadforest:keeper',ru:'Передать список Хранителю',en:'Deliver the record to the Keeper',doneRu:'Лес помнит своих защитников. Запись сохранена, награда получена.',doneEn:'The forest remembers its protectors. Record preserved and reward received.'},
] as const satisfies readonly {id:DeadForestObjectId;ru:string;en:string;doneRu:string;doneEn:string}[];
export function flDfRemembranceValid(v:unknown,completed:boolean):v is DfRemembranceStage{return Number.isInteger(v)&&Number(v)>=0&&Number(v)<=4&&(completed||v===0);}
export function flDfRemembranceGoal(s:State){return s.completed&&flDfRemembranceValid(s.remembrance,true)&&s.remembrance<4?DF_REMEMBRANCE_STEPS[s.remembrance as 0|1|2|3]:null;}
export function flDfRemembranceInteract(s:State,h:Hero,key:DeadForestObjectId,gates:ReadonlySet<DeadForestGate>){
 const goal=flDfRemembranceGoal(s),ref=[...DEAD_FOREST_MAP.objects,...DEAD_FOREST_MAP.sites].find(r=>r.id===key);
 if(!goal||goal.id!==key||!ref||!DEAD_FOREST_MAP.walkable(s.hero,gates)||!DEAD_FOREST_MAP.walkable(ref.p,gates)||flGridDistance(s.hero,ref.p)>1)return false;
 s.remembrance=(s.remembrance+1) as DfRemembranceStage;
 if(s.remembrance===4){h.gold+=DF_REMEMBRANCE_REWARD.gold;h.xp+=DF_REMEMBRANCE_REWARD.xp;h.crystals+=DF_REMEMBRANCE_REWARD.crystals;}
 return true;
}
