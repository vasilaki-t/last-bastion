import type {FlPoint} from './forgottenLands';
import {DEAD_FOREST_MAP,type DeadForestGate,type DeadForestObjectId} from './forgottenDeadForestMap';
import {flGridCombatReach,type FlCombatGrid} from './forgottenRegionalCombat';
const rows=[
 ['watch','bastion','Лесной дозор','Forest watch','Последний безопасный очаг среди сухих деревьев. Хранитель бережёт выживших.','A shelter among dry trees, where the Keeper protects survivors.',undefined],
 ['camp','camp','Покинутый лагерь','Abandoned camp','Лесорубы оставили западный лагерь, когда привычные тропы стали опасными.','Woodcutters left the western camp when familiar trails became dangerous.',undefined],
 ['westBridge','westBridge','Западная переправа','West crossing','Старый мост связывает берега западной части леса.','An old bridge connects the western banks.',undefined],
 ['centerBridge','centerBridge','Средняя переправа','Central crossing','Средняя переправа ведёт из дозора к северным рощам.','The central crossing leads from the watch toward the northern groves.',undefined],
 ['eastBridge','eastBridge','Восточная переправа','East crossing','Камни на краях восточного моста помнят путь к северо-восточным руинам.','Stones beside the east bridge remember the way to the northeastern ruins.',undefined],
 ['shrine','shrine','Пепельное святилище','Ash shrine','У древнего святилища остались следы пепла. Здесь Хранитель ищет ответы.','Ash lingers at an old shrine. The Keeper seeks answers here.',undefined],
 ['ruin','ruin','Руины рощи','Grove ruins','Каменные остатки на востоке скрывают память об исчезнувшей роще.','Eastern stones preserve the memory of a vanished grove.',undefined],
 ['crypt','secretChest','Склеп','Crypt','Под каменным сводом остались следы тех, кто покинул лес много лет назад.','The vault holds traces of those who left the forest long ago.','crypt'],
 ['entGrove','ent','Роща энта','Ent grove','Территория древнего стража. Здесь лес хранит свою самую давнюю память.','An ancient guardian’s domain, where the forest holds its oldest memories.','ent'],
 ['return','portal','Камень возврата','Return stone','Камень у дозора напоминает, что странствие не требует забывать прежние земли.','The waystone reminds travellers that journeys need not leave earlier lands behind.',undefined],
] as const;
export type FlDfLandmarkId=`deadforest:landmark:${typeof rows[number][0]}`;
const refs=[...DEAD_FOREST_MAP.objects,...DEAD_FOREST_MAP.sites,...DEAD_FOREST_MAP.spawns];
export const FL_DF_LANDMARKS=rows.map(([local,ref,name,en,ru,descEn,gate])=>{const id=('deadforest:landmark:'+local) as FlDfLandmarkId,p=local==='watch'?DEAD_FOREST_MAP.home:refs.find(x=>x.id==='deadforest:'+ref)?.p;if(!p)throw Error('Missing DF landmark '+id);return {id,p:{...p},name,en,ru,descEn,gate};});
const bridges=['deadforest:landmark:westBridge','deadforest:landmark:centerBridge','deadforest:landmark:eastBridge'] as const;
const grid=(gates:ReadonlySet<DeadForestGate>):FlCombatGrid=>({width:DEAD_FOREST_MAP.width,height:DEAD_FOREST_MAP.height,walkable:p=>DEAD_FOREST_MAP.walkable(p,gates)});
export function flDfDiscoverLandmarks(known:readonly FlDfLandmarkId[],hero:FlPoint,gates:ReadonlySet<DeadForestGate>){const g=grid(gates);return [...known,...FL_DF_LANDMARKS.filter(l=>!known.includes(l.id)&&(!l.gate||gates.has(l.gate))&&flGridCombatReach(g,hero,l.p,2)).map(l=>l.id)];}
export function validateFlDfLandmarks(raw:unknown,gates:ReadonlySet<DeadForestGate>):raw is FlDfLandmarkId[]{return Array.isArray(raw)&&raw.length<=FL_DF_LANDMARKS.length&&new Set(raw).size===raw.length&&raw.every(id=>typeof id==='string'&&FL_DF_LANDMARKS.some(l=>l.id===id&&(!l.gate||gates.has(l.gate))));}
export function flDfBridgeSeal(known:readonly FlDfLandmarkId[]){return bridges.every(id=>known.includes(id));}
export const FL_DF_BRIDGE_SEAL={id:'deadforest:seal:threeCrossings',name:'Знак трёх переправ',en:'Three Crossings Seal',description:'Памятный знак за исследование всех трёх мостов. Не даёт боевых бонусов.',descEn:'A keepsake for exploring all three bridges. No combat bonus.'} as const;
export type FlDfWorldRead={stage:number;completed:boolean;claimed:readonly DeadForestObjectId[];kills:{ancientEnt:number};landmarks:readonly FlDfLandmarkId[];patrolRaids:number;raidActive:boolean};
export function flDfWorldContext(s:FlDfWorldRead){const rescued=s.claimed.includes('deadforest:rescue'),ent=s.kills.ancientEnt===1,done=s.completed&&s.stage===5;
 const result=[{id:'survivors',name:'Лесорубы',en:'Woodcutters',ru:rescued?'Лесоруб спасён.':'Западный лагерь остаётся опасным.',descEn:rescued?'The woodcutter was rescued.':'The western camp remains dangerous.'},{id:'keeper',name:'Хранитель',en:'Keeper',ru:done?'Дело Хранителя завершено.':ent?'Древний энт повержен. Доложи Хранителю.':'Хранитель ищет причину бедствия.',descEn:done?'The Keeper’s task is complete.':ent?'The Ancient Ent fell. Report to the Keeper.':'The Keeper seeks the cause of the trouble.'}];
 if(s.claimed.includes('deadforest:cryptGate'))result.push({id:'crypt',name:'Склеп',en:'Crypt',ru:'Путь в склеп открыт.',descEn:'The crypt passage is open.'});if(s.claimed.includes('deadforest:bossGate'))result.push({id:'ent',name:'Роща энта',en:'Ent grove',ru:ent?'Древний страж побеждён.':'Врата рощи открыты; страж ещё не побеждён.',descEn:ent?'The ancient guardian was defeated.':'The grove gate is open; the guardian has not fallen.'});return result;
}
export function flDfReturnActivities(s:FlDfWorldRead){if(!s.completed||s.stage!==5)return [];const a:{id:string;name:string;en:string;ru:string;descEn:string}[]=[];
 if(s.landmarks.length<FL_DF_LANDMARKS.length)a.push({id:'chronicle',name:'Летопись леса',en:'Forest chronicle',ru:'Исследовано '+s.landmarks.length+'/'+FL_DF_LANDMARKS.length+' мест.',descEn:'Places discovered: '+s.landmarks.length+'/'+FL_DF_LANDMARKS.length+'.'});
 if(!flDfBridgeSeal(s.landmarks))a.push({id:'crossings',name:FL_DF_BRIDGE_SEAL.name,en:FL_DF_BRIDGE_SEAL.en,ru:FL_DF_BRIDGE_SEAL.description,descEn:FL_DF_BRIDGE_SEAL.descEn});
 a.push({id:'explore',name:'Лесные тропы',en:'Forest trails',ru:'Свободное исследование и местные ресурсы; возвращение не обязательно для сюжета.',descEn:'Free exploration and local resources; returning is optional for the story.'});
 a.push({id:'patrol',name:'Боевой дозор',en:'Patrol raid',ru:s.raidActive?'Дозор уже начат.':'Можно вызвать дозор у заставы. Побед: '+s.patrolRaids,descEn:s.raidActive?'A patrol is underway.':'Start a patrol at the watch. Wins: '+s.patrolRaids});
 return a;
}
