import {CURSED_MARSH_MAP,type CursedMarshObjectId,type CursedMarshGate} from './forgottenCursedMarshMap';
import {flGridDistance} from './forgottenRegionalCombat';
import type {FlPoint} from './forgottenLands';
export type MarshRemedyStage=0|1|2|3|4;
type State={completed:boolean;remedy:MarshRemedyStage;hero:FlPoint;tick:number;nodes:Partial<Record<CursedMarshObjectId,number>>};
type Hero={gold:number;xp:number;souls:number;wood:number};
export const MARSH_REMEDY_REWARD={gold:40,xp:30,souls:2} as const;
export const MARSH_REMEDY_STEPS=[
 {ids:['marsh:herbalist'],ru:'Спросить травницу о лекарстве',en:'Ask the herbalist about a remedy',doneRu:'Травнице нужен свежий камыш. Собери один пучок у любого из двух истоков.',doneEn:'The herbalist needs fresh reeds. Collect one bundle at either reed bed.'},
 {ids:['marsh:reed1','marsh:reed2'],ru:'Собрать свежий камыш',en:'Gather fresh reeds',doneRu:'Камыш отложен для лекарства. Отнеси его травнице.',doneEn:'The reeds are reserved for the remedy. Bring them to the herbalist.'},
 {ids:['marsh:herbalist'],ru:'Передать камыш травнице',en:'Give the reeds to the herbalist',doneRu:'Лекарство готово. Доставь его Хранителю переправ.',doneEn:'The remedy is ready. Deliver it to the Crossing keeper.'},
 {ids:['marsh:keeper'],ru:'Доставить лекарство в дозор',en:'Deliver the remedy to the watch',doneRu:'Дозор получил лекарство. Награда получена.',doneEn:'The watch received its remedy. Reward received.'},
] as const satisfies readonly {ids:readonly CursedMarshObjectId[];ru:string;en:string;doneRu:string;doneEn:string}[];
export function flMarshRemedyValid(v:unknown,completed:boolean):v is MarshRemedyStage{return Number.isInteger(v)&&Number(v)>=0&&Number(v)<=4&&(completed||v===0);}
export function flMarshRemedyGoal(s:State){return s.completed&&flMarshRemedyValid(s.remedy,true)&&s.remedy<4?MARSH_REMEDY_STEPS[s.remedy as 0|1|2|3]:null;}
export function flMarshRemedyReady(s:State,id:CursedMarshObjectId){const g=flMarshRemedyGoal(s);return !!g&&(g.ids as readonly CursedMarshObjectId[]).includes(id)&&(s.remedy!==1||(s.nodes[id]??0)<=s.tick);}
export function flMarshRemedyInteract(s:State,h:Hero,id:CursedMarshObjectId,gates:ReadonlySet<CursedMarshGate>,harvest:()=>boolean){
 const ref=CURSED_MARSH_MAP.objects.find(r=>r.id===id);
 if(!flMarshRemedyReady(s,id)||!ref||!CURSED_MARSH_MAP.walkable(s.hero,gates)||!CURSED_MARSH_MAP.walkable(ref.p,gates)||flGridDistance(s.hero,ref.p)>1)return false;
 if(s.remedy===1){if(!harvest())return false;h.wood--;}// real gather starts normal node cooldown; reserve newly collected bundle for this quest
 s.remedy=(s.remedy+1) as MarshRemedyStage;
 if(s.remedy===4){h.gold+=MARSH_REMEDY_REWARD.gold;h.xp+=MARSH_REMEDY_REWARD.xp;h.souls+=MARSH_REMEDY_REWARD.souls;}
 return true;
}
