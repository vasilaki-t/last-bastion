import {CRYSTAL_MINES_MAP,type CrystalMinesGate} from './forgottenCrystalMinesMap';
import {createFlRegionLandmarkCatalog,discoverFlRegionLandmarks,validateFlRegionLandmarks,flRegionBadgeEarned} from './forgottenRegionLandmarkCatalog';
import type {FlGridPoint} from './forgottenRegionalCombat';
const GATES:readonly CrystalMinesGate[]=['grotto','titan'];
/** Actual map sites, not mission claims; all reachable before gates. */
export const FL_CM_LANDMARKS=createFlRegionLandmarkCatalog('crystal',CRYSTAL_MINES_MAP,[
 {sourceId:'crystal:westVein',ru:'Старая жила мерцает в стене. Здесь шахтёры отмечали богатые породы.',descEn:'The old vein glints in the wall. Miners marked rich deposits here.'},
 {sourceId:'crystal:collapsedShaft',ru:'Обвал оставил узкий безопасный проход вдоль уцелевших опор.',descEn:'The collapse left a narrow safe passage beside surviving supports.'},
 {sourceId:'crystal:eastVein',ru:'На востоке видны следы работы мастеров и россыпи кристаллов.',descEn:'Traces of the miners and crystal deposits can be seen in the east.'},
 {sourceId:'crystal:bridgeW',ru:'Западный мост соединяет шахтёрские тропы над подземной водой.',descEn:'The west bridge connects mining trails above underground water.'},
 {sourceId:'crystal:bridgeE',ru:'По восточному мосту возили руду к дозору.',descEn:'Ore was hauled toward the watch over the east bridge.'},
 {sourceId:'crystal:tunnelN',ru:'Северный тоннель проходит через высокий каменный гребень.',descEn:'The northern tunnel passes through the high stone ridge.'},
 {sourceId:'crystal:tunnelM',ru:'Средний тоннель — прямой путь между дозором и восточными жилами.',descEn:'The central tunnel is a direct route between the watch and eastern veins.'},
 {sourceId:'crystal:tunnelS',ru:'Южный тоннель выводит к старым выработкам.',descEn:'The southern tunnel leads toward the old workings.'},
],GATES);
export type FlCmLandmarkId=(typeof FL_CM_LANDMARKS)[number]['id'];
const THREE_TUNNELS:readonly FlCmLandmarkId[]=['crystal:landmark:tunnelN','crystal:landmark:tunnelM','crystal:landmark:tunnelS'];
export const FL_CM_TUNNEL_SEAL={id:'crystal:seal:threeTunnels',name:'Знак картографа тоннелей',en:'Tunnel cartographer seal'} as const;
export const flCmDiscover=(known:readonly FlCmLandmarkId[],hero:FlGridPoint,g:ReadonlySet<CrystalMinesGate>)=>discoverFlRegionLandmarks(CRYSTAL_MINES_MAP,FL_CM_LANDMARKS,known,hero,g);
export const flCmValidateLandmarks=(v:unknown,g:ReadonlySet<CrystalMinesGate>):v is FlCmLandmarkId[]=>validateFlRegionLandmarks(FL_CM_LANDMARKS,v,g);
export const flCmTunnelSeal=(known:readonly FlCmLandmarkId[])=>flRegionBadgeEarned(FL_CM_LANDMARKS,known,THREE_TUNNELS);
