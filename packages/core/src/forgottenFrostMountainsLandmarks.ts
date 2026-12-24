import {FROST_MOUNTAINS_MAP,type FrostMountainsGate} from './forgottenFrostMountainsMap';
import {createFlRegionLandmarkCatalog,discoverFlRegionLandmarks,validateFlRegionLandmarks,flRegionBadgeEarned} from './forgottenRegionLandmarkCatalog';
import type {FlGridPoint} from './forgottenRegionalCombat';

export type FlFrostLandmarkId=`frost:landmark:${string}`;
const GATES:readonly FrostMountainsGate[]=['lowerPermit','highPermit','secret','boss'];
// High permit is canonically earned after lower permit. Expand only the constructor's
// proof; live discovery uses the actual gate set so locked tiles cannot reveal lore.
const proofMap={...FROST_MOUNTAINS_MAP,walkable:(p:FlGridPoint,g:ReadonlySet<FrostMountainsGate>)=>FROST_MOUNTAINS_MAP.walkable(p,g.has('highPermit')?new Set([...g,'lowerPermit']):g)};
export const FL_FROST_LANDMARKS=createFlRegionLandmarkCatalog('frost',proofMap,[
 {sourceId:'frost:valleyCamp',ru:'В долинном лагере путники оставляли припасы для следующей экспедиции.',descEn:'Travelers left provisions for the next expedition at the valley camp.'},
 {sourceId:'frost:riverBridge1',ru:'Северная переправа соединяет тропы над ледяной рекой.',descEn:'The northern crossing connects trails above the icy river.'},
 {sourceId:'frost:riverBridge2',ru:'Южный мост помнит караваны, идущие к снежному дозору.',descEn:'The southern bridge remembers caravans bound for the Snow Watch.'},
 {sourceId:'frost:lowerPass',ru:'Нижний перевал ведёт в край горных проводников.',descEn:'The lower pass leads into the lands of the mountain guides.'},
 {sourceId:'frost:eastPass',ru:'Восточный проход укрывает путников от северного ветра.',descEn:'The eastern passage shelters travelers from the north wind.'},
 {sourceId:'frost:mountainScout',ru:'Здесь разведчики отмечали безопасные тропы средней высоты.',descEn:'Scouts marked the safe mid-elevation trails here.'},
 {sourceId:'frost:middlePass',ru:'Камни среднего прохода покрыты следами старых меток.',descEn:'The rocks of the middle passage carry traces of old markers.'},
 {sourceId:'frost:highPass',ru:'С высокого прохода видны заснеженные гребни.',descEn:'Snow-covered ridges are visible from the high passage.'},
 {sourceId:'frost:summitPass',ru:'В седловине снег круглый год скрывает старые дороги.',descEn:'Snow in the saddle hides old roads throughout the year.'},
 {sourceId:'frost:summitKeeper',ru:'На высоком перевале хранители провожали смельчаков к вершине.',descEn:'Keepers bid brave travelers farewell at the high survey.'},
],GATES);
const REQUIRED:readonly FlFrostLandmarkId[]=['frost:landmark:lowerPass','frost:landmark:middlePass','frost:landmark:highPass','frost:landmark:summitPass'];
export const FL_FROST_PASS_SEAL={id:'frost:seal:fourPasses',name:'Знак четырёх перевалов',en:'Seal of four passes'} as const;
export const flFrostDiscover=(known:readonly FlFrostLandmarkId[],hero:FlGridPoint,g:ReadonlySet<FrostMountainsGate>)=>discoverFlRegionLandmarks(FROST_MOUNTAINS_MAP,FL_FROST_LANDMARKS,known,hero,g);
export const flFrostValidateLandmarks=(v:unknown,g:ReadonlySet<FrostMountainsGate>):v is FlFrostLandmarkId[]=>validateFlRegionLandmarks(FL_FROST_LANDMARKS,v,g);
export const flFrostPassSeal=(known:readonly FlFrostLandmarkId[])=>flRegionBadgeEarned(FL_FROST_LANDMARKS,known,REQUIRED);
