import {content,legacyDifficulty} from '@lb/content';

export const RECORDS_KEY='lb_records_v1';
export interface Rec {wave:number;level:number;kills:number;won:boolean;at:number}
export type PersonalRecords=Record<string,Rec>;
export const recKey=(hero:string,diff:string,endless:boolean)=>`${hero}|${diff}|${endless?'e':'c'}`;
export const betterRecord=(a:Rec|undefined,b:Rec)=>!a||b.wave>a.wave||(b.wave===a.wave&&(b.won!==a.won?b.won:b.kills>a.kills));
const n=(v:unknown,max:number)=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max;
export function readPersonalRecords(raw:string|null):PersonalRecords{
  const out:PersonalRecords={};
  try{
    const data=JSON.parse(raw??'null');if(!data||typeof data!=='object'||Array.isArray(data))return out;
    for(const [key,value] of Object.entries(data)){
      const [h,d,m,...rest]=key.split('|'),v=value as Rec;
      const diff=d?.replace(/^v[234]-/,'');
      if(rest.length||!Object.hasOwn(content.heroes,h)||!['c','e'].includes(m)||!diff||!Object.hasOwn(content.difficulty,diff)&&!Object.hasOwn(legacyDifficulty,diff))continue;
      if(v&&n(v.wave,1e6)&&n(v.level,1e6)&&n(v.kills,1e8)&&n(v.at,253402300799999)&&typeof v.won==='boolean')
        out[key]={wave:v.wave,level:v.level,kills:v.kills,won:v.won,at:v.at};
    }
  }catch{/* invalid data has no records */}
  return out;
}
export function mergePersonalRecords(a:PersonalRecords,b:PersonalRecords):PersonalRecords{
  const out={...a};for(const [k,v] of Object.entries(b))if(betterRecord(out[k],v))out[k]=v;return out;
}
