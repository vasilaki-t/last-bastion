import type {Localized} from './fifthChronicle';
type March='main'|'flank';
export type MarchChoices=Partial<Record<number,March>>;
type MarchDef={stage:number;gate:0|1|2|3;name:Localized;detail:Localized;extra:{wave:number;enemy:string};aid:{stage:number;wave:number;from:string;to:string;description:Localized}};
const tr=(ru:string,en:string):Localized=>({ru,en});
/** A longer, riskier alternative remaps the road, adds a guard, and changes an actual subsequent encounter. */
export const MARCHES:readonly MarchDef[]=[
 {stage:5,gate:0,name:tr('Северный проход','North passage'),detail:tr('Длиннее, и в первой засаде ещё один латник. Если пройдёшь, в горне одного лекаря заменит стрелок.','Longer, with an extra armored guard in the first ambush. Finish and one forge healer becomes a marksman.'),extra:{wave:1,enemy:'plate'},aid:{stage:6,wave:2,from:'healer',to:'crossbow',description:tr('Северный проход отрезал снабжение: один лекарь горна заменён стрелком.','The north passage cut supplies: a forge healer is replaced by a marksman.')}} ,
 {stage:8,gate:2,name:tr('Южная протока','South channel'),detail:tr('Длиннее, и у среднего брода лишний колдун. Победа лишит осадный отряд у причала катапульты.','Longer, and the middle ford has an extra warlock. Victory removes a catapult from the wharf siege party.'),extra:{wave:2,enemy:'warlock'},aid:{stage:9,wave:3,from:'catapult',to:'crossbow',description:tr('Южная протока обошла осадную колонну: катапульту у причала заменили стрелки.','The south channel outflanked the siege column: marksmen replace the wharf catapult.')}} ,
 {stage:15,gate:2,name:tr('Юго-восточный склон','Southeast slope'),detail:tr('Длиннее, и у второго заслона ещё один латник. Победа лишит Титана одного лекаря во втором отряде.','Longer, with an extra armored guard in the second ambush. Victory deprives the Titan’s second party of a healer.'),extra:{wave:2,enemy:'plate'},aid:{stage:16,wave:2,from:'healer',to:'crossbow',description:tr('Обоз обошёл полевой лазарет: во втором отряде Титана лекарь заменён стрелком.','The convoy bypassed the field hospital: a healer in the Titan’s second party is replaced by a marksman.')}} ,
 {stage:19,gate:0,name:tr('Северные ворота','North gate'),detail:tr('Длиннее, и в последнем кордоне ещё один колдун. Победа оставит первый отряд Капитана без лекаря.','Longer, with an extra warlock at the last cordon. Victory leaves the Captain’s first party without its healer.'),extra:{wave:3,enemy:'warlock'},aid:{stage:20,wave:1,from:'healer',to:'crossbow',description:tr('Северные ворота перерезали путь подкреплениям: лекарь первого отряда Капитана заменён стрелком.','The north gate cut the reinforcement road: a marksman replaces the Captain’s first healer.')}} ,
];
export const marchDef=(stage:number)=>MARCHES.find(m=>m.stage===stage);
export const marchChoice=(stage:number,choices?:MarchChoices):March=>marchDef(stage)&&choices?.[stage]==='flank'?'flank':'main';
export const marchAid=(stage:number,choices?:MarchChoices)=>MARCHES.find(m=>m.aid.stage===stage&&marchChoice(m.stage,choices)==='flank')?.aid;
export function validMarches(raw:unknown,stage:number):raw is MarchChoices{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
 return Object.entries(raw).every(([key,value])=>String(Number(key))===key&&!!marchDef(Number(key))&&Number(key)<=stage&&(value==='main'||value==='flank'));
}
export function marchEnemies(stage:number,wave:number,choices:MarchChoices|undefined,enemies:readonly string[]){
 const out=[...enemies],def=marchDef(stage),aid=marchAid(stage,choices);
 if(def&&marchChoice(stage,choices)==='flank'&&def.extra.wave===wave)out.push(def.extra.enemy);
 if(aid?.wave===wave){const i=out.indexOf(aid.from);if(i>=0)out[i]=aid.to;}
 return out;
}
