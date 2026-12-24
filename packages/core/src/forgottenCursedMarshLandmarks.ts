import {CURSED_MARSH_MAP,type CursedMarshGate} from './forgottenCursedMarshMap';
import {createFlRegionLandmarkCatalog,discoverFlRegionLandmarks,validateFlRegionLandmarks,flRegionBadgeEarned} from './forgottenRegionLandmarkCatalog';
import type {FlGridPoint} from './forgottenRegionalCombat';

/** Chronicle only. Map-bound discovery does not activate wards or open gates. */
const GATES:readonly CursedMarshGate[]=['crypt','necromancer'];
export type FlMarshLandmarkId=`marsh:landmark:${string}`;
export const FL_MARSH_LANDMARKS=createFlRegionLandmarkCatalog('marsh',CURSED_MARSH_MAP,[
 {sourceId:'marsh:witchShrine',ru:'Камни древнего святилища укрывают исток. У воды остались знаки хранителей.',descEn:'Old shrine stones shelter the spring. Marks of the keepers remain by the water.'},
 {sourceId:'marsh:village',ru:'Когда-то в этой деревне сушили травы и чинили настилы. Теперь дороги почти исчезли.',descEn:'Villagers once dried herbs and repaired boardwalks here. The old roads have nearly vanished.'},
 {sourceId:'marsh:cryptRuins',ru:'Руины у входа в склеп. На камне остались вырезанные имена; это не ключ к вратам.',descEn:'Ruins outside the crypt entrance. Names remain carved into the stone; they are not a key to the gate.'},
 {sourceId:'marsh:graveyard',ru:'Над старым кладбищем стоит низкий туман. Его уцелевшие камни видны с восточной тропы.',descEn:'Low mist hangs over the old graveyard. Its surviving stones are visible from the eastern trail.'},
 {sourceId:'marsh:westBridge',ru:'Переправа связывает дозор со святилищем; под настилом течёт болотная вода.',descEn:'The boardwalk links the watch to the shrine, with marsh water flowing beneath it.'},
 {sourceId:'marsh:northBridge',ru:'Северный настил ведёт к руинам, не открывая запечатанного склепа.',descEn:'The northern boardwalk leads to the ruins, but does not open the sealed crypt.'},
 {sourceId:'marsh:southBridge',ru:'По этой переправе жители ходили между дозором и деревней.',descEn:'Villagers once used this crossing between the watch and their hamlet.'},
 {sourceId:'marsh:eastBridge',ru:'Восточный настил ведёт к юго-восточным островам. За проходом следуют другие тропы.',descEn:'The eastern boardwalk reaches the southeastern islands, with more paths beyond.'},
],GATES);
const FOUR_CROSSINGS:readonly FlMarshLandmarkId[]=['marsh:landmark:westBridge','marsh:landmark:northBridge','marsh:landmark:southBridge','marsh:landmark:eastBridge'];
export const FL_MARSH_FOUR_CROSSINGS={id:'marsh:seal:fourCrossings',name:'Знак четырёх переправ',en:'Seal of four crossings'} as const;
export const flMarshDiscover=(known:readonly FlMarshLandmarkId[],hero:FlGridPoint,gates:ReadonlySet<CursedMarshGate>)=>discoverFlRegionLandmarks(CURSED_MARSH_MAP,FL_MARSH_LANDMARKS,known,hero,gates);
export const flMarshValidateLandmarks=(value:unknown,gates:ReadonlySet<CursedMarshGate>):value is FlMarshLandmarkId[]=>validateFlRegionLandmarks(FL_MARSH_LANDMARKS,value,gates);
export const flMarshFourCrossings=(known:readonly FlMarshLandmarkId[])=>flRegionBadgeEarned(FL_MARSH_LANDMARKS,known,FOUR_CROSSINGS);

/** Derive a single optional next visit from real local state. No mission, prize or timer. */
export function flMarshChronicleGoal(known:readonly FlMarshLandmarkId[]){
 return FL_MARSH_LANDMARKS.find(l=>!known.includes(l.id))??null;
}
