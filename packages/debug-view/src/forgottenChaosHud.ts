import {CHAOS_LANDS_MAP as map,type ChaosLandsSpecies} from '../../core/src/forgottenChaosLandsMap';
import {CHAOS_STORY,flChaosMissionGoal,flChaosOptionalGoal,type ChaosMissionGoal,type ChaosMissionState} from '../../core/src/forgottenChaosLandsMissions';
type F=(ru:string,en:string)=>string;
type Names=[string,string];
const mobs:Record<ChaosLandsSpecies,Names>={riftHound:['Гончая разлома','Rift hound'],voidBoar:['Кабан пустоты','Void boar'],chaosWisp:['Дух хаоса','Chaos wisp'],chaosBandit:['Разбойник хаоса','Chaos bandit'],chaosRare:['Редкий зверь хаоса','Rare chaos beast'],riftWarden:['Страж разлома','Rift warden'],chaosGuardian:['Страж хаоса','Chaos guardian'],chaosGod:['Бог Хаоса','Chaos God']};
const refs=new Map([...map.objects,...map.sites].map(o=>[o.id,o]));
const spawns=new Map(map.spawns.map(o=>[o.id,o]));
export function chaosGoalLabel(g:ChaosMissionGoal|null,f:F):string|null{
 if(!g)return null;if(g.kind==='mob'){const m=spawns.get(g.id);return m?f('Победи: ','Defeat: ')+f(...mobs[m.species]):null;}
 const o=refs.get(g.id);if(!o)return null;if(g.kind==='site')return 'kind' in o?null:f('Осмотри: ','Inspect: ')+f(o.name,o.en);if(!('kind' in o))return null;
 const action:Names=o.kind==='npc'?['Поговори: ','Speak to: ']:o.kind==='gate'?['Открой: ','Open: ']:o.kind==='rescue'?['Спаси: ','Rescue: ']:o.kind==='ore'||o.kind==='wood'?['Собери: ','Gather: ']:o.kind==='chest'||o.kind==='relic'?['Найди: ','Find: ']:['Цель: ','Goal: '];
 return f(...action)+f(o.name,o.en);
}
export function chaosHudModel(s:ChaosMissionState,o:{active:boolean;completed:boolean;side:boolean;goal?:ChaosMissionGoal|null},f:F){
 if(!o.active)return {title:f('Земли хаоса','Chaos Lands'),detail:f('Регион пока закрыт','Region locked'),guide:f('Недоступно','Unavailable'),aria:f('Регион пока закрыт','Region locked'),enabled:false,goal:null};
 const side=o.side?flChaosOptionalGoal(s):null,goal=o.goal!==undefined?o.goal:side??flChaosMissionGoal(s),story=CHAOS_STORY[s.stage],label=chaosGoalLabel(goal,f);
 const title=side?f('Тайна святилища','Shrine secret'):story?f(story.ru,story.en)+' · '+(s.stage+1)+'/5':f('Земли хаоса освобождены','Chaos Lands liberated');
 if(label){const report=goal?.id==='chaos:keeper'&&s.stage>0;const text=report?f('Доложи: ','Report to: ')+f('Хранитель мироздания','Reality keeper'):label;
  const detail=text+(s.stage===2&&!side?' · '+f('Якоря ','Anchors ')+['riftAnchor1','riftAnchor2','riftAnchor3'].filter(k=>s.claimed.includes(('chaos:'+k) as `chaos:${string}`)).length+'/3':'');
  return {title,detail,guide:report?f('К NPC','To NPC'):f('К цели','Guide'),aria:f('Проложить путь: ','Plot route: ')+detail,enabled:true,goal};}
 if(o.completed&&s.stage===5&&!goal)return {title,detail:f('Пятое оружие открыто · исследуй земли','Fifth weapon unlocked · explore the lands'),guide:f('Карта','Map'),aria:f('Открыть карту','Open map'),enabled:true,goal:null};
 return {title,detail:f('Цель пока недоступна','Objective unavailable'),guide:f('К цели','Guide'),aria:f('Цель пока недоступна','Objective unavailable'),enabled:false,goal:null};
}
