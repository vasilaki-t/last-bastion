import {content} from '@lb/content';
import {FIFTH_TOTAL,readFifth,fifthReplayCheckpoint,type FifthCheckpoint} from './fifthStrike';
export const STORY_SNAPSHOTS_KEY='lb_story_entries_v1';
export type StoryEntries={version:1;heroes:Record<string,{seed:number;stages:Record<number,FifthCheckpoint>}>};
export const emptyStoryEntries=():StoryEntries=>({version:1,heroes:{}});
export function readStoryEntries(raw:string|null,validate=readFifth):StoryEntries|null{
 if(raw===null)return emptyStoryEntries();
 try{const v=JSON.parse(raw);if(v?.version!==1||!v.heroes||typeof v.heroes!=='object'||Array.isArray(v.heroes))return null;
 const out=emptyStoryEntries();
 for(const [hero,entry] of Object.entries(v.heroes) as [string,any][]){
  if(!Object.hasOwn(content.heroes,hero)||!Number.isSafeInteger(entry?.seed)||!entry.stages||typeof entry.stages!=='object'||Array.isArray(entry.stages))return null;
  const stages:Record<number,FifthCheckpoint>={};
  for(const [key,value] of Object.entries(entry.stages)){const stage=Number(key),p=validate(JSON.stringify(value));
   if(!p||String(stage)!==key||p.hero!==hero||p.seed!==entry.seed||p.stage!==stage||p.stage>=FIFTH_TOTAL||p.sunken||p.openingSaved||p.replayOrigin)return null;stages[stage]=p;
  }
  out.heroes[hero]={seed:entry.seed,stages};
 }return out;}catch{return null;}
}
/** Save the first actual entry to each mission; later retries, detours and replays cannot replace it. */
export function captureStoryEntry(rows:StoryEntries,p:FifthCheckpoint):StoryEntries{
 if(p.stage>=FIFTH_TOTAL||p.sunken||p.openingSaved||p.replayOrigin||!readFifth(JSON.stringify(p)))return rows;
 const old=rows.heroes[p.hero],stages=old?.seed===p.seed?old.stages:{};
 if(stages[p.stage])return rows;
 return {version:1,heroes:{...rows.heroes,[p.hero]:{seed:p.seed,stages:{...stages,[p.stage]:structuredClone(p)}}}};
}
export function mergeStoryEntries(local:StoryEntries,incoming:StoryEntries):StoryEntries{
 const heroes={...incoming.heroes,...local.heroes};
 for(const [id,old] of Object.entries(local.heroes)){const other=incoming.heroes[id];if(other?.seed===old.seed)heroes[id]={seed:old.seed,stages:{...other.stages,...old.stages}};}
 return {version:1,heroes};
}
export function storyReplayBase(current:FifthCheckpoint|null,stage:number,entries:StoryEntries):FifthCheckpoint|null{
 if(!current||current.sunken||!Number.isInteger(stage)||stage<0||stage>=current.stage||stage>=FIFTH_TOTAL)return null;
 const row=entries.heroes[current.hero],entry=row?.seed===current.seed?row.stages[stage]:undefined;
 if(entry)return {...structuredClone(entry),bonusRequested:undefined,sunken:undefined,replayOrigin:'entry'};
 // The first mission never receives carry; reconstruct the original starting kit from the campaign seed.
 if(stage===0)return {version:1,hero:current.hero,seed:current.seed,stage:0,smith:false,healer:false,...(current.guided?{guided:true as const}:{}),replayOrigin:'entry'};
 return fifthReplayCheckpoint(current,stage);
}
