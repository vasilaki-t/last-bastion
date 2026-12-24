import {FIRE_LANDS_MAP as map,type FireLandsSpecies} from '../../core/src/forgottenFireLandsMap';
import {FIRE_STORY,flFireMissionGoal,flFireOptionalGoal,type FireMissionGoal,type FireMissionState} from '../../core/src/forgottenFireLandsMissions';
import {FL_LEGENDARY_GEAR} from '../../core/src/forgottenLegendaryGear';
import type {FlGear} from '../../core/src/forgottenLands';
type F=(ru:string,en:string)=>string;
type Names=[string,string];
const mobs:Record<FireLandsSpecies,Names>={emberHound:['Пепельная гончая','Ember hound'],magmaBoar:['Магмовый кабан','Magma boar'],flameWisp:['Огненный дух','Flame wisp'],ashBandit:['Пепельный разбойник','Ash bandit'],infernalRare:['Инфернальный зверь','Infernal beast'],cinderWarden:['Страж хранилища','Cinder warden'],forgeGuardian:['Страж горна','Forge guardian'],demonLord:['Повелитель демонов','Demon Lord']};
const refs=new Map([...map.objects,...map.sites].map(o=>[o.id,o]));
const spawns=new Map(map.spawns.map(o=>[o.id,o]));
export function fireGoalLabel(g:FireMissionGoal|null,f:F):string|null{
 if(!g)return null;if(g.kind==='mob'){const m=spawns.get(g.id);return m?f('Победи: ','Defeat: ')+f(...mobs[m.species]):null;}
 const o=refs.get(g.id);if(!o)return null;if(g.kind==='site')return 'kind' in o?null:f('Осмотри: ','Inspect: ')+f(o.name,o.en);if(!('kind' in o))return null;
 const action:Names=o.kind==='npc'?['Поговори: ','Speak to: ']:o.kind==='gate'?['Открой: ','Open: ']:o.kind==='rescue'?['Спаси: ','Rescue: ']:o.kind==='ore'||o.kind==='wood'?['Собери: ','Gather: ']:o.kind==='chest'||o.kind==='relic'?['Найди: ','Find: ']:['Цель: ','Goal: '];
 return f(...action)+f(o.name,o.en);
}
/** No new grants. Only the validated completion and actual shared hero gear can show earned status. */
export function fireLegendaryDisplay(gear:readonly FlGear[],canonicalClaim:boolean,f:F){
 const item=FL_LEGENDARY_GEAR.emberMantle,owned=canonicalClaim&&gear.includes('emberMantle');
 return {name:f(item.name,item.en),bonus:f('Броня','Armor')+' +'+item.bonuses.armor+' · '+f('Регенерация','Regeneration')+' +'+item.bonuses.regen,owned,status:owned?f('Получено · надето постоянно','Earned · permanently equipped'):f('Награда за победу над Повелителем демонов и сдачу задания','Reward for defeating Demon Lord and reporting to the keeper')};
}
export function fireHudModel(s:FireMissionState,o:{active:boolean;completed:boolean;side:boolean;goal?:FireMissionGoal|null},f:F){
 if(!o.active)return {title:f('Огненные земли','Fire Lands'),detail:f('Регион пока закрыт','Region locked'),guide:f('Недоступно','Unavailable'),aria:f('Регион пока закрыт','Region locked'),enabled:false,goal:null};
 const side=o.side?flFireOptionalGoal(s):null,goal=o.goal!==undefined?o.goal:side??flFireMissionGoal(s),story=FIRE_STORY[s.stage],label=fireGoalLabel(goal,f);
 const title=side?f('Тайна хранилища','Vault secret'):story?f(story.ru,story.en)+' · '+(s.stage+1)+'/5':f('Огненные земли освобождены','Fire Lands liberated');
 if(label){const report=goal?.id==='fire:keeper'&&s.stage>0;const text=report?f('Доложи: ','Report to: ')+f('Хранитель горна','Forge keeper'):label;
  const detail=text+(s.stage===2&&!side?' · '+f('Искры ','Sparks ')+['ember1','ember2','ember3'].filter(k=>s.claimed.includes(('fire:'+k) as `fire:${string}`)).length+'/3':'');
  return {title,detail,guide:report?f('К NPC','To NPC'):f('К цели','Guide'),aria:f('Проложить путь: ','Plot route: ')+detail,enabled:true,goal};}
 if(o.completed&&s.stage===5&&!goal)return {title,detail:f('Легендарная награда получена · исследуй земли','Legendary reward earned · explore the lands'),guide:f('Карта','Map'),aria:f('Открыть карту','Open map'),enabled:true,goal:null};
 return {title,detail:f('Цель пока недоступна','Objective unavailable'),guide:f('К цели','Guide'),aria:f('Цель пока недоступна','Objective unavailable'),enabled:false,goal:null};
}
