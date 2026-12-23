import {content} from '@lb/content';
import {FIFTH_TOTAL,fifthRouteName,fifthReplayChoices,fifthReplaySelected,type FifthCheckpoint} from './fifthStrike';
export const STORY_CAMPAIGN_RECORD_KEY='lb_fifth_campaign_records_v1';
export type CampaignScore={falls:number;ms:number};
export type CampaignRecords=Partial<Record<string,CampaignScore>>;
const routes=new Set(['same','short','sheltered','ridge','provisions','scouts','flank','flank-provisions','flank-scouts','smith','healer','both']);
export function campaignRecordId(p:FifthCheckpoint,smith=p.smith,healer=p.healer):string|null{
 if(p.stage===0&&!smith&&!healer)return null;
 if(p.stage===0)return `${p.hero}:0:${smith&&healer?'both':smith?'smith':'healer'}`;
 const selected=fifthReplaySelected(p),choices=fifthReplayChoices(p);
 const variant=p.stage===2?fifthRouteName(p):choices.includes(selected)?selected:choices[0]??'same';
 return `${p.hero}:${p.stage}:${variant}`;
}
const validId=(id:string)=>{
 const [hero,stage,variant,...rest]=id.split(':'),n=Number(stage);
 return !rest.length&&Object.hasOwn(content.heroes,hero)&&String(n)===stage&&Number.isInteger(n)&&n>=0&&n<FIFTH_TOTAL&&routes.has(variant)&&
   (n===0?['both','smith','healer'].includes(variant):n===2?['short','sheltered','ridge'].includes(variant):!['both','smith','healer','short','sheltered','ridge'].includes(variant));
};
const validScore=(v:unknown):v is CampaignScore=>{
 if(!v||typeof v!=='object')return false;
 const {falls,ms}=v as CampaignScore;
 return Number.isSafeInteger(falls)&&falls>=0&&falls<=1000&&Number.isSafeInteger(ms)&&ms>0&&ms<=3_600_000;
};
export function readCampaignRecords(raw:string|null):CampaignRecords{
 const result:CampaignRecords={};
 try{
  const p=JSON.parse(raw??'null');
  if(p?.version!==1||!p.scores||typeof p.scores!=='object'||Array.isArray(p.scores))return result;
  for(const [id,v] of Object.entries(p.scores))if(validId(id)&&validScore(v))result[id]={falls:v.falls,ms:v.ms};
 }catch{}
 return result;
}
export function campaignRecordBetter(old:CampaignScore|undefined,score:CampaignScore){
 return !old||score.falls<old.falls||score.falls===old.falls&&score.ms<old.ms;
}
export function improveCampaignRecord(old:CampaignRecords,id:string,score:CampaignScore):CampaignRecords|null{
 if(!validId(id)||!validScore(score)||!campaignRecordBetter(old[id],score))return null;
 return {...old,[id]:{...score}};
}
export function mergeCampaignRecords(a:CampaignRecords,b:CampaignRecords){
 let result=a;for(const [id,score] of Object.entries(b))if(score)result=improveCampaignRecord(result,id,score)??result;
 return result;
}
export function campaignStageRecords(records:CampaignRecords,hero:string,stage:number){
 const prefix=`${hero}:${stage}:`;
 return Object.entries(records).filter(([id,score])=>id.startsWith(prefix)&&!!score).map(([id,score])=>({variant:id.slice(prefix.length),score:score!}))
  .sort((a,b)=>a.score.falls-b.score.falls||a.score.ms-b.score.ms||a.variant.localeCompare(b.variant));
}
export function campaignCleanCount(records:CampaignRecords,hero:string,first:number,last:number){
 let count=0;for(let i=first;i<=last;i++)if(campaignStageRecords(records,hero,i).some(r=>r.score.falls===0))count++;
 return count;
}
