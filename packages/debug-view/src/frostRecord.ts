import { content } from '@lb/content';

export const FROST_RECORD_KEY='lb_frost_practice_v1';
export type FrostRecords=Partial<Record<string,number>>;
const validTime=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0&&v<=3_600_000;
export function readFrostRecords(raw:string|null):FrostRecords{
  try{
    const p=JSON.parse(raw??'null');
    if(!p||p.version!==1||typeof p.byHero!=='object'||!p.byHero||Array.isArray(p.byHero))return {};
    const records:FrostRecords={};
    for(const [id,v] of Object.entries(p.byHero))if(Object.hasOwn(content.heroes,id)&&validTime(v))records[id]=v;
    return records;
  }catch{return {};}
}
export function improveFrostRecord(old:FrostRecords,hero:string,ms:number):FrostRecords|null{
  if(!Object.hasOwn(content.heroes,hero)||!validTime(ms))return null;
  const previous=old[hero];
  if(previous!==undefined&&previous<=ms)return null;
  return {...old,[hero]:ms};
}
