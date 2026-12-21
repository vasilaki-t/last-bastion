import {expect,it} from 'vitest';
import {FifthBattle,fifthReplayCheckpoint,readFifth,FIFTH_TOTAL,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const root:FifthCheckpoint={version:1,hero:'warrior',seed:19,stage:0,smith:true,healer:true};
it('makes a loadable temporary checkpoint only for cleared stages; drops future stars and phase choices',()=>{
  const carry=new FifthBattle(root).g.carryOut();
  const p:FifthCheckpoint={...root,stage:FIFTH_TOTAL,carry,stars:[5,18],path:'sheltered',tactic:'scouts',bonusRequested:true};
  const old=JSON.stringify(p);
  const replay=fifthReplayCheckpoint(p,7)!;
  expect(replay).toMatchObject({hero:p.hero,stage:7,seed:p.seed,carry:p.carry,stars:[5],path:'sheltered'});
  expect(replay.tactic).toBeUndefined();
  expect(replay.bonusRequested).toBeUndefined();
  expect(readFifth(JSON.stringify(replay))).not.toBeNull();
  expect(JSON.stringify(p)).toBe(old);
  expect(fifthReplayCheckpoint(p,FIFTH_TOTAL)).toBeNull();
  expect(fifthReplayCheckpoint({...p,stage:7},7)).toBeNull();
  expect(fifthReplayCheckpoint(p,0)).toBeNull();
});
