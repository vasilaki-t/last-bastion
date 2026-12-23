import {content} from '@lb/content';
import {FIFTH_TOTAL,fifthReplayChoices,fifthReplaySelected,type FifthCheckpoint} from './fifthStrike';

export const STORY_REPLAY_RECORD_KEY='lb_fifth_replay_records_v1';
export type ReplayScore={falls:number;ms:number};
export type ReplayRecords=Partial<Record<string,ReplayScore>>;
const modes=new Set(['short','sheltered','provisions','scouts','same','flank','flank-provisions','flank-scouts']);
export function replayRecordId(p:FifthCheckpoint){
  const options=fifthReplayChoices(p);
  const selected=fifthReplaySelected(p);
  return `${p.hero}:${p.stage}:${p.replayOrigin==='entry'?'entry-':''}${selected&&options.includes(selected)?selected:'same'}`;
}
const validId=(key:string)=>{
  const fields=key.split(':'),[hero,index,mode]=fields;
  const n=Number(index);
  return fields.length===3&&Object.hasOwn(content.heroes,hero)&&String(n)===index&&Number.isInteger(n)&&n>=0&&n<FIFTH_TOTAL&&(mode.startsWith('entry-')?modes.has(mode.slice(6))&&(n>=2||mode==='entry-same'):n>=2&&modes.has(mode));
};
const validScore=(s:unknown):s is ReplayScore=>{
  if(!s||typeof s!=='object')return false;
  const {falls,ms}=s as ReplayScore;
  return Number.isInteger(falls)&&falls>=0&&falls<=1000&&Number.isSafeInteger(ms)&&ms>0&&ms<=3_600_000;
};
export function readReplayRecords(raw:string|null):ReplayRecords{
  try{
    const p=JSON.parse(raw??'null');
    if(p?.version!==1||!p.scores||typeof p.scores!=='object'||Array.isArray(p.scores))return {};
    const results:ReplayRecords={};
    for(const [id,s] of Object.entries(p.scores))if(validId(id)&&validScore(s))results[id]={falls:s.falls,ms:s.ms};
    return results;
  }catch{return {};}
}
export function improveReplayRecord(old:ReplayRecords,id:string,result:ReplayScore):ReplayRecords|null{
  if(!validId(id)||!validScore(result))return null;
  const before=old[id];
  if(before&&(before.falls<result.falls||before.falls===result.falls&&before.ms<=result.ms))return null;
  return {...old,[id]:{...result}};
}
