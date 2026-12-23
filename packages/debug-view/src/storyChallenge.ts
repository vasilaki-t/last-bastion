import {storyReplayBase,type StoryEntries} from './storySnapshots';
import {FIFTH_TOTAL,fifthReplayCheckpoint,fifthReplayChoices,fifthReplayWithChoice,type FifthCheckpoint,type FifthReplayChoice} from './fifthStrike';
import {campaignCleanCount,campaignRecordId,campaignStageRecords,type CampaignRecords} from './campaignRecords';
import {replayRecordId,type ReplayRecords} from './storyReplayRecords';
export type StoryChallengeReason='alternate'|'safer'|'first'|'retry';
export type StoryChallengeGoal={stage:number;choice:FifthReplayChoice;checkpoint:FifthCheckpoint;reason:StoryChallengeReason};
export function storyChallengePlan(hero:string,current:FifthCheckpoint|null,original:CampaignRecords,replays:ReplayRecords,entries?:StoryEntries){
 const cleanOriginal=campaignCleanCount(original,hero,0,FIFTH_TOTAL-1);
 const cleanReplays=Object.entries(replays).filter(([id,s])=>id.startsWith(hero+':')&&s?.falls===0).length;
 let available=0,covered=0;
 const goals:StoryChallengeGoal[]=[];
 if(current?.hero===hero){
  for(let stage=2;stage<Math.min(current.stage,FIFTH_TOTAL);stage++){
   const base=entries?storyReplayBase(current,stage,entries):fifthReplayCheckpoint(current,stage);if(!base)continue;
   const normal=campaignStageRecords(original,hero,stage);
   for(const choice of fifthReplayChoices(base)){
    available++;
    const checkpoint=fifthReplayWithChoice(base,choice),normalId=campaignRecordId(checkpoint);
    const saved=normalId?original[normalId]:undefined,played=replays[replayRecordId(checkpoint)];
    if(saved?.falls===0||played?.falls===0){covered++;continue;}
    const reason:StoryChallengeReason=saved?'safer':played?'retry':
      normal.length&&choice!=='same'?'alternate':'first';
    goals.push({stage,choice,checkpoint,reason});
   }
  }
 }
 const priority:Record<StoryChallengeReason,number>={alternate:0,safer:1,first:2,retry:3};
 goals.sort((a,b)=>priority[a.reason]-priority[b.reason]||a.stage-b.stage||a.choice.localeCompare(b.choice));
 return {cleanOriginal,cleanReplays,available,covered,next:goals[0]??null};
}
