import {FROST_MOUNTAINS_MAP,type FrostMountainsObjectId,type FrostMountainsGate} from './forgottenFrostMountainsMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type FrostRecallStage=0|1|2|3|4;
type State={completed:boolean;recallTrial:FrostRecallStage;hero:FlPoint;claimed:FrostMountainsObjectId[];landmarks:readonly string[]};
type Hero={gold:number;xp:number;crystals:number};
export const FROST_RECALL_REWARD={gold:55,xp:35,crystals:3} as const;
export const FROST_RECALL_STEPS=[
 {id:'frost:keeper',ru:'Узнать о безопасном спуске',en:'Ask about the safe descent',doneRu:'Хранитель просит испытать путь эвакуации с вершины.',doneEn:'The Keeper asks you to test the summit evacuation route.'},
 {id:'frost:portal',ru:'Настроить камень возврата',en:'Attune the return stone',doneRu:'Камень настроен. Поднимись к снежной седловине.',doneEn:'Stone attuned. Climb to the snow saddle.'},
 {id:'frost:summitPass',ru:'Проверить точку эвакуации',en:'Survey the evacuation point',doneRu:'Точка проверена. Нажми «Возврат», находясь здесь.',doneEn:'Point surveyed. Press Return while standing here.'},
 {id:'frost:summitPass',ru:'Использовать возврат со снежной седловины',en:'Use Return from the snow saddle',doneRu:'Безопасный спуск испытан. Награда получена.',doneEn:'Safe descent tested. Reward received.'},
] as const satisfies readonly {id:FrostMountainsObjectId;ru:string;en:string;doneRu:string;doneEn:string}[];
export function flFrostRecallValid(s:State){const n=s.recallTrial;return Number.isInteger(n)&&n>=0&&n<=4&&(s.completed||n===0)&&(n<2||s.claimed.includes('frost:portal'))&&(n<3||s.landmarks.includes('frost:landmark:summitPass'));}
export function flFrostRecallGoal(s:State){return s.completed&&flFrostRecallValid(s)&&s.recallTrial<4?FROST_RECALL_STEPS[s.recallTrial as 0|1|2|3]:null;}
export function flFrostRecallNear(s:State,key:FrostMountainsObjectId,gates:ReadonlySet<FrostMountainsGate>){const ref=[...FROST_MOUNTAINS_MAP.objects,...FROST_MOUNTAINS_MAP.sites].find(r=>r.id===key);return !!ref&&(!ref.gate||gates.has(ref.gate))&&FROST_MOUNTAINS_MAP.walkable(s.hero,gates)&&FROST_MOUNTAINS_MAP.walkable(ref.p,gates)&&flGridDistance(s.hero,ref.p)<=1;}
export function flFrostRecallInteract(s:State,key:FrostMountainsObjectId,gates:ReadonlySet<FrostMountainsGate>,attune:()=>boolean){const goal=flFrostRecallGoal(s);if(s.recallTrial===3||!goal||goal.id!==key||!flFrostRecallNear(s,key,gates))return false;if(s.recallTrial===1&&!attune())return false;if(s.recallTrial===2&&!s.landmarks.includes('frost:landmark:summitPass'))return false;s.recallTrial=(s.recallTrial+1) as FrostRecallStage;return true;}
export function flFrostRecallReady(s:State,gates:ReadonlySet<FrostMountainsGate>){return s.recallTrial===3&&flFrostRecallValid(s)&&flFrostRecallNear(s,'frost:summitPass',gates);}
export function flFrostRecallReward(s:State,h:Hero){s.recallTrial=4;h.gold+=FROST_RECALL_REWARD.gold;h.xp+=FROST_RECALL_REWARD.xp;h.crystals+=FROST_RECALL_REWARD.crystals;}
