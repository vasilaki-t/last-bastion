import {FROST_MOUNTAINS_MAP as map,type FrostMountainsSpecies} from '../../core/src/forgottenFrostMountainsMap';
import {FROST_STORY,flFrostMissionGoal,flFrostOptionalGoal,flFrostMissionGates,type FrostMissionGoal,type FrostMissionState} from '../../core/src/forgottenFrostMountainsMissions';
type F=(ru:string,en:string)=>string;
type Names=[string,string];
const mobs:Record<FrostMountainsSpecies,Names>={frostWolf:['Морозный волк','Frost wolf'],iceBoar:['Ледяной кабан','Ice boar'],snowWisp:['Снежный дух','Snow wisp'],frostBandit:['Разбойник перевалов','Frost bandit'],frostRare:['Морозный йети','Frost yeti'],cavernWarden:['Страж пещеры','Cavern warden'],summitGuardian:['Страж вершины','Summit guardian'],frostDragon:['Ледяной дракон','Ice Dragon']};
const refs=new Map([...map.objects,...map.sites].map(o=>[o.id,o]));
const spawns=new Map(map.spawns.map(o=>[o.id,o]));
/** Display only, from actual named map objects and engine-selected goals. Never writes progress. */
export function frostGoalLabel(g:FrostMissionGoal|null,f:F):string|null{
 if(!g)return null;if(g.kind==='mob'){const m=spawns.get(g.id);return m?f('Победи: ','Defeat: ')+f(...mobs[m.species]):null;}
 const o=refs.get(g.id);if(!o)return null;
 if(g.kind==='site')return 'kind' in o?null:f('Осмотри: ','Inspect: ')+f(o.name,o.en);
 if(!('kind' in o))return null;
 const action:Names=o.kind==='npc'?['Поговори: ','Speak to: ']:o.kind==='gate'?['Открой: ','Open: ']:o.kind==='rescue'?['Спаси: ','Rescue: ']:o.kind==='ore'||o.kind==='wood'?['Собери: ','Gather: ']:o.kind==='chest'||o.kind==='relic'?['Найди: ','Find: ']:['Цель: ','Goal: '];
 return f(...action)+f(o.name,o.en);
}
export type FrostHudOptions={active:boolean;completed:boolean;side:'cache'|'cavern'|null};
/** Permit state is canonical mission gate projection, not inventory, XP, or the boss's HP.
 * Active/completed come from the validated engine; this model never unlocks a region or weapon slot. */
export function frostHudModel(s:FrostMissionState,o:FrostHudOptions,f:F){
 const gates=flFrostMissionGates(s);
 const permits=[{id:'lowerPermit',label:f('Нижний перевал','Lower pass'),unlocked:gates.has('lowerPermit')},{id:'highPermit',label:f('Высокий перевал','High pass'),unlocked:gates.has('highPermit')}];
 if(!o.active)return {title:f('Ледяные горы','Frost Mountains'),detail:f('Регион пока закрыт','Region locked'),guide:f('Недоступно','Unavailable'),aria:f('Регион пока закрыт','Region locked'),enabled:false,goal:null,permits:permits.map(p=>({...p,unlocked:false}))};
 const side=o.side?flFrostOptionalGoal(s,o.side):null,goal=side??flFrostMissionGoal(s),story=FROST_STORY[s.stage],label=frostGoalLabel(goal,f);
 const title=side?o.side==='cache'?f('Снежный тайник','Snow cache'):f('Тайна пещеры','Cavern secret'):story?f(story.ru,story.en)+' · '+(s.stage+1)+'/5':f('Ледяные горы освобождены','Frost Mountains liberated');
 if(label){const report=goal?.id==='frost:keeper'&&s.stage>0;
  const text=report?f('Доложи: ','Report to: ')+f('Хранитель перевалов','Pass keeper'):label;
  return {title,detail:text,guide:report?f('К NPC','To NPC'):f('К цели','Guide'),aria:f('Проложить путь: ','Plot route: ')+text,enabled:true,goal,permits};
 }
 if(o.completed&&s.stage===5&&!goal)return {title,detail:f('Четвёртый слот открыт · исследуй горы','Fourth slot unlocked · explore the mountains'),guide:f('Карта','Map'),aria:f('Открыть карту','Open map'),enabled:true,goal:null,permits};
 return {title,detail:f('Цель пока недоступна','Objective unavailable'),guide:f('К цели','Guide'),aria:f('Цель пока недоступна','Objective unavailable'),enabled:false,goal:null,permits};
}
