import {CHAOS_LANDS_MAP,type ChaosLandsGate} from './forgottenChaosLandsMap';
import {createFlRegionLandmarkCatalog,discoverFlRegionLandmarks,validateFlRegionLandmarks,flRegionBadgeEarned} from './forgottenRegionLandmarkCatalog';
import type {FlGridPoint} from './forgottenRegionalCombat';
export type FlChaosLandmarkId=`chaos:landmark:${string}`;
const GATES:readonly ChaosLandsGate[]=['rift','god'];
/** Discover only the twelve existing, accessible map sites. Lore never opens a gate or awards stats. */
export const FL_CHAOS_LANDMARKS=createFlRegionLandmarkCatalog('chaos',CHAOS_LANDS_MAP,[
 {sourceId:'chaos:shatteredCamp',ru:'В лагере на осколке путники отмечали безопасные дороги среди расколотого мира.',descEn:'Travelers at the shard camp marked safe paths through the fractured world.'},
 {sourceId:'chaos:memoryRuins',ru:'В руинах памяти сохранились надписи о землях, существовавших до разлома.',descEn:'Inscriptions among the memory ruins recall lands that existed before the fracture.'},
 {sourceId:'chaos:timeSpire',ru:'Камни шпиля времени окружают старую дорогу между осколками.',descEn:'Stones of the time spire surround an ancient road between fragments.'},
 {sourceId:'chaos:matterFracture',ru:'Разлом материи показывает, как отдельные острова удержались над пустотой.',descEn:'The matter fracture reveals islands that remained suspended above the void.'},
 {sourceId:'chaos:chaosSanctum',ru:'Перед святилищем видны последние знаки порядка. Они не отпирают врата Бога Хаоса.',descEn:'The last marks of order stand before the sanctum. They do not open the Chaos God gate.'},
 {sourceId:'chaos:riftRuins',ru:'У расколотого святилища сохранился древний порог. Тайник всё ещё может быть запечатан.',descEn:'An ancient threshold survives at the shattered shrine. The cache may still be sealed.'},
 {sourceId:'chaos:westernBridge',ru:'Мост отголосков соединяет последний рубеж и лагерь на осколке.',descEn:'Echo bridge connects the last refuge to the shard camp.'},
 {sourceId:'chaos:memoryBridge',ru:'Указатель памяти отмечает дорогу к мосту и острову древних руин.',descEn:'The memory marker marks the road toward the bridge and the island of ancient ruins.'},
 {sourceId:'chaos:timeBridge',ru:'Отметка времени стоит у подхода к мосту на северный шпиль.',descEn:'The time marker stands near the bridge approach to the northern spire.'},
 {sourceId:'chaos:easternBridge',ru:'Отметка порядка стоит на восточной дороге, ведущей к святилищу.',descEn:'The order marker sits on the eastern road leading toward the sanctum.'},
 {sourceId:'chaos:matterBridge',ru:'Мост материи ведёт на большую южную платформу.',descEn:'Matter bridge leads onto the broad southern platform.'},
 {sourceId:'chaos:riftBridge',ru:'Мост разлома позволяет вернуться от святилища к рубежу.',descEn:'Rift bridge provides a way back from the shrine to the refuge.'},
],GATES);
const CROSSINGS:readonly FlChaosLandmarkId[]=['chaos:landmark:westernBridge','chaos:landmark:memoryBridge','chaos:landmark:timeBridge','chaos:landmark:easternBridge','chaos:landmark:matterBridge','chaos:landmark:riftBridge'];
export const FL_CHAOS_CROSSING_SEAL={id:'chaos:seal:sixEchoes',name:'Знак шести связей',en:'Seal of six links'} as const;
export const flChaosDiscover=(known:readonly FlChaosLandmarkId[],hero:FlGridPoint,g:ReadonlySet<ChaosLandsGate>)=>discoverFlRegionLandmarks(CHAOS_LANDS_MAP,FL_CHAOS_LANDMARKS,known,hero,g);
export const flChaosValidateLandmarks=(v:unknown,g:ReadonlySet<ChaosLandsGate>):v is FlChaosLandmarkId[]=>validateFlRegionLandmarks(FL_CHAOS_LANDMARKS,v,g);
export const flChaosCrossingSeal=(known:readonly FlChaosLandmarkId[])=>flRegionBadgeEarned(FL_CHAOS_LANDMARKS,known,CROSSINGS);
