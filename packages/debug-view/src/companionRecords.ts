import {content,DIFFICULTY_IDS} from '@lb/content';
import {EXPEDITION_ROUTES,type ExpeditionRouteId,type Game} from '@lb/core';
export const COMPANION_RECORD_KEY='lb_companion_records_v1',COMPANION_RECORD_LIMIT=120;
export type CompanionRecord={hero:string;ally:string;route:ExpeditionRouteId;difficulty:string;won:boolean;waves:number;wall:number;seconds:number;at:number};
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
export const companionRecordId=(r:Pick<CompanionRecord,'hero'|'ally'|'route'|'difficulty'>)=>[r.hero,r.ally,r.route,r.difficulty].join(':');
export function validCompanionRecord(raw:unknown):CompanionRecord|null{
 if(!raw||typeof raw!=='object')return null;const r=raw as CompanionRecord;
 if(!Object.hasOwn(content.heroes,r.hero)||!Object.hasOwn(content.heroes,r.ally)||r.hero===r.ally||!EXPEDITION_ROUTES.some(x=>x.id===r.route)||!DIFFICULTY_IDS.some(x=>x===r.difficulty)||typeof r.won!=='boolean'||!integer(r.waves,0,10)||r.won&&r.waves!==10||!integer(r.wall,0,100)||r.won&&r.wall<1||!integer(r.seconds,1,86400)||!integer(r.at,0,253402300799999))return null;
 return {hero:r.hero,ally:r.ally,route:r.route,difficulty:r.difficulty,won:r.won,waves:r.waves,wall:r.wall,seconds:r.seconds,at:r.at};
}
export function compareCompanion(a:CompanionRecord,b:CompanionRecord){return Number(b.won)-Number(a.won)||b.waves-a.waves||b.wall-a.wall||(a.won?a.seconds-b.seconds:0);}
export function mergeCompanionRecords(local:readonly CompanionRecord[],incoming:readonly CompanionRecord[]):CompanionRecord[]{
 const rows=new Map<string,CompanionRecord>();for(const r of [...local,...incoming]){const v=validCompanionRecord(r);if(!v)continue;const id=companionRecordId(v),old=rows.get(id);if(!old||compareCompanion(v,old)<0)rows.set(id,v);}
 return [...rows.values()].sort((a,b)=>b.at-a.at||companionRecordId(a).localeCompare(companionRecordId(b))).slice(0,COMPANION_RECORD_LIMIT);
}
export function readCompanionRecords(raw:string|null):CompanionRecord[]{
 try{const v=JSON.parse(raw??'null');return v?.version===1&&Array.isArray(v.records)?mergeCompanionRecords([],v.records.slice(0,COMPANION_RECORD_LIMIT)):[];}catch{return [];}
}
export function companionResult(g:Game,at:number):CompanionRecord|null{
 if(g.state==='playing'||g.playerCount!==2||!g.expedition?.id.startsWith('training'))return null;
 return validCompanionRecord({hero:g.heroClassOf(0),ally:g.heroClassOf(1),route:g.expedition.route??'meadow',difficulty:g.difficultyId,won:g.state==='won',waves:g.state==='won'?10:g.clearedWave,wall:Math.max(g.state==='won'?1:0,Math.min(100,Math.ceil(100*g.w.hp[g.bastionId]/g.w.maxHp[g.bastionId]))),seconds:Math.max(1,Math.floor(g.tick*g.dt)),at});
}
