import {CURSED_MARSH_MAP,type CursedMarshObjectId,type CursedMarshSpecies} from '../../core/src/forgottenCursedMarshMap';

type Localize=(ru:string,en:string)=>string;
export type MarshHudGoal={kind:'object'|'site'|'mob';id:CursedMarshObjectId};
type Names=[string,string];
const mobNames:Record<CursedMarshSpecies,Names>={
 swampHound:['Болотная гончая','Swamp hound'],bogBoar:['Топяной кабан','Bog boar'],
 mireWisp:['Дух трясины','Mire wisp'],boneBandit:['Костяной разбойник','Bone bandit'],
 swampRare:['Редкий болотный зверь','Rare swamp beast'],cryptWarden:['Страж склепа','Crypt warden'],
 graveGuardian:['Страж кладбища','Grave guardian'],necromancer:['Некромант','Necromancer'],
};
const refs=new Map([...CURSED_MARSH_MAP.objects,...CURSED_MARSH_MAP.sites].map(o=>[o.id,o]));
const spawns=new Map(CURSED_MARSH_MAP.spawns.map(m=>[m.id,m]));
/** Only describes an actual engine-provided goal. Does not unlock regions, route, award, infer or mutate progress. */
export function marshGoalLabel(goal:MarshHudGoal|null,F:Localize):string|null {
 if(!goal)return null;
 if(goal.kind==='mob'){const m=spawns.get(goal.id);return m?F('Победи: ','Defeat: ')+F(...mobNames[m.species]):null;}
 const o=refs.get(goal.id);if(!o)return null;
 if(goal.kind==='site')return 'kind' in o?null:F('Осмотри: ','Inspect: ')+F(o.name,o.en);
 if(!('kind' in o))return null;
 const action:Names=o.kind==='npc'?['Поговори: ','Speak to: ']:o.kind==='gate'?['Открой: ','Open: ']:o.kind==='rescue'?['Спаси: ','Rescue: ']:o.kind==='ore'||o.kind==='wood'?['Собери: ','Gather: ']:o.kind==='relic'||o.kind==='chest'?['Найди: ','Find: ']:['Цель: ','Goal: '];
 return F(...action)+F(o.name,o.en);
}
/** Compact, accessible display model for the future validated regional controller. */
export function marshHudModel(goal:MarshHudGoal|null,context:{active:boolean;completed:boolean;done?:number;need?:number},F:Localize){
 if(!context.active)return {detail:F('Регион пока закрыт','Region locked'),guide:F('Недоступно','Unavailable'),aria:F('Регион пока закрыт','Region locked'),enabled:false};
 const text=marshGoalLabel(goal,F);
 if(text){
  const valid=Number.isSafeInteger(context.done)&&Number.isSafeInteger(context.need)&&context.done!>=0&&context.need!>0&&context.done!<=context.need!;
  const detail=text+(valid?' · '+context.done+'/'+context.need:'');
  return {detail,guide:F('К цели','Guide'),aria:F('Проложить путь: ','Plot route: ')+text,enabled:true};
 }
 if(context.completed&&!goal)return {detail:F('Болота освобождены · исследуй мир','Marsh liberated · explore the world'),guide:F('Карта','Map'),aria:F('Открыть карту','Open map'),enabled:true};
 return {detail:F('Цель пока недоступна','Objective unavailable'),guide:F('К цели','Guide'),aria:F('Цель пока недоступна','Objective unavailable'),enabled:false};
}
