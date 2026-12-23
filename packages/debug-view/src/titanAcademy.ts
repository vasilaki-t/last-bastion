import {HUNT_BOSS_IDS,type HuntBossId,campaignHeroesV4} from '@lb/content';
import {ACADEMY_LIMIT,ACADEMY_HEROES,academyCheckpoint} from './academy';
export const TITAN_ACADEMY_KEY='lb_titan_academy_v1';
export type TitanRecords=Record<string,number>;
export const titanTrialId=(hero:string,boss:HuntBossId)=>hero+':'+boss;
const valid=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>0&&Number(v)<=ACADEMY_LIMIT*1000;
export function titanTrialRecord(raw:string|null):TitanRecords{
 try {const v=JSON.parse(raw??'null');if(v?.version!==1||!v.best||typeof v.best!=='object')return {};const out:TitanRecords={};
 for(const h of ACADEMY_HEROES)for(const boss of HUNT_BOSS_IDS){const id=titanTrialId(h,boss);if(valid(v.best[id]))out[id]=v.best[id];}return out;}catch{return {};}
}
export function titanTrialWin(records:TitanRecords,hero:string,boss:HuntBossId,ms:number):TitanRecords|null{
 if(!Object.hasOwn(campaignHeroesV4,hero)||!HUNT_BOSS_IDS.includes(boss)||!valid(ms))return null;
 const id=titanTrialId(hero,boss);return records[id]!==undefined&&records[id]<=ms?null:{...records,[id]:ms};
}
export const titanCheckpoint=(hero:string,boss:HuntBossId)=>academyCheckpoint(hero,boss==='iron_colossus'?9:boss==='rime_hunter'?3:6);
