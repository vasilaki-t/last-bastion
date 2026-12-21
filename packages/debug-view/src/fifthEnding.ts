import { BROKEN_AMBUSH_STAGE, FIFTH_TOTAL, FORGE_ARMORY_STAGE, FOURTH_BEACON_STAGE, HIDDEN_ANCHOR_STAGE, RESERVE_WATER_STAGE, SIEGE_RESERVE_STAGE, lastConvoyAid, type FifthCheckpoint } from './fifthStrike';

const outcomes=[
  [FORGE_ARMORY_STAGE,'armory'],[FOURTH_BEACON_STAGE,'beacon'],[RESERVE_WATER_STAGE,'water'],
  [BROKEN_AMBUSH_STAGE,'crossing'],[SIEGE_RESERVE_STAGE,'reserve'],[HIDDEN_ANCHOR_STAGE,'anchor']
] as const;
type Outcome=typeof outcomes[number][1];
export function fifthEnding(p:FifthCheckpoint){
  if(p.stage!==FIFTH_TOTAL)return null;
  return {
    rescued:p.smith?(p.healer?'both':'smith'):p.healer?'healer':'none',
    helped:lastConvoyAid({...p,stage:FIFTH_TOTAL-2}),
    effects:outcomes.filter(([i])=>p.stars?.includes(i)).map(([,key]):Outcome=>key),
  } as const;
}
