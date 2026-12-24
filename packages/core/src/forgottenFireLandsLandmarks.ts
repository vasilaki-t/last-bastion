import {FIRE_LANDS_MAP,type FireLandsGate} from './forgottenFireLandsMap';
import {createFlRegionLandmarkCatalog,discoverFlRegionLandmarks,validateFlRegionLandmarks,flRegionBadgeEarned} from './forgottenRegionLandmarkCatalog';
import type {FlGridPoint} from './forgottenRegionalCombat';

export type FlFireLandmarkId=`fire:landmark:${string}`;
const GATES:readonly FireLandsGate[]=['vault','demon'];
/** Bound only to actual map sites; lore never opens the vault or Demon gate. */
export const FL_FIRE_LANDMARKS=createFlRegionLandmarkCatalog('fire',FIRE_LANDS_MAP,[
 {sourceId:'fire:ashCamp',ru:'Путники собирались в пепельном лагере перед переходом через лаву.',descEn:'Travelers gathered at the ash camp before crossing the lava.'},
 {sourceId:'fire:magmaCrossing',ru:'Лавовая переправа — уцелевшая дорога к древней кузне.',descEn:'The magma crossing is a surviving road to the ancient forge.'},
 {sourceId:'fire:infernalForge',ru:'В древней кузне когда-то закаляли доспехи дозора.',descEn:'The ancient forge once tempered the watch’s armor.'},
 {sourceId:'fire:summitGate',ru:'У стен цитадели стоят старые знаки предостережения. Они не отпирают врата.',descEn:'Old warning signs stand outside the citadel. They do not open its gate.'},
 {sourceId:'fire:vaultRuins',ru:'У хранилища осталась кладка из чёрного обсидиана. Тайник ещё может быть запечатан.',descEn:'Black obsidian masonry survives outside the vault. The cache may still be sealed.'},
 {sourceId:'fire:westBridge',ru:'Мост чёрного камня связывает дозор с западными жилами.',descEn:'Blackstone bridge links the watch with the western veins.'},
 {sourceId:'fire:northBridge',ru:'Северный мост ведёт от пепельных склонов к старым дорогам кузни.',descEn:'North bridge leads from ash slopes toward the old forge roads.'},
 {sourceId:'fire:eastBridge',ru:'Мост огня соединяет центральную область и восточные скалы.',descEn:'Fire bridge connects the central land with the eastern rocks.'},
 {sourceId:'fire:southEastBridge',ru:'Южный мост когда-то служил ремесленникам и караванам.',descEn:'South bridge once served craftsmen and caravans.'},
 {sourceId:'fire:coreBridge',ru:'Над раскалённым ядром проходит узкий прочный настил.',descEn:'A narrow sturdy deck crosses the glowing core.'},
 {sourceId:'fire:craterRim',ru:'На краю кратера видны слои древних извержений.',descEn:'Layers of ancient eruptions can be seen along the crater rim.'},
],GATES);
const CROSSINGS:readonly FlFireLandmarkId[]=['fire:landmark:magmaCrossing','fire:landmark:westBridge','fire:landmark:northBridge','fire:landmark:eastBridge','fire:landmark:southEastBridge','fire:landmark:coreBridge'];
export const FL_FIRE_CROSSING_SEAL={id:'fire:seal:sixCrossings',name:'Знак шести переправ',en:'Seal of six crossings'} as const;
export const flFireDiscover=(known:readonly FlFireLandmarkId[],hero:FlGridPoint,g:ReadonlySet<FireLandsGate>)=>discoverFlRegionLandmarks(FIRE_LANDS_MAP,FL_FIRE_LANDMARKS,known,hero,g);
export const flFireValidateLandmarks=(v:unknown,g:ReadonlySet<FireLandsGate>):v is FlFireLandmarkId[]=>validateFlRegionLandmarks(FL_FIRE_LANDMARKS,v,g);
export const flFireCrossingSeal=(known:readonly FlFireLandmarkId[])=>flRegionBadgeEarned(FL_FIRE_LANDMARKS,known,CROSSINGS);
