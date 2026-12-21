import {expect,it} from 'vitest';
import {improveReplayRecord,readReplayRecords,replayRecordId} from '../../debug-view/src/storyReplayRecords';
import {type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:2,smith:true,healer:true,path:'short'};
it('keeps distinct bests by hero and route, preferring a safer victory over a faster one',()=>{
  const short=replayRecordId(p),sheltered=replayRecordId({...p,path:'sheltered'}),mage=replayRecordId({...p,hero:'mage'});
  expect(new Set([short,sheltered,mage]).size).toBe(3);
  const old=improveReplayRecord({},short,{falls:1,ms:9000})!;
  expect(improveReplayRecord(old,short,{falls:2,ms:1000})).toBeNull();
  const update=improveReplayRecord(old,short,{falls:0,ms:22000})!;
  expect(improveReplayRecord(update,short,{falls:0,ms:21000})?.[short]).toEqual({falls:0,ms:21000});
  expect(improveReplayRecord(update,short,{falls:0,ms:23000})).toBeNull();
  expect(improveReplayRecord(old,sheltered,{falls:7,ms:500})?.[short]).toEqual(old[short]);
});
it('reads only well-formed per-stage local bests',()=>{
  const id=replayRecordId(p),valid={falls:0,ms:13000};
  expect(readReplayRecords(JSON.stringify({version:1,scores:{[id]:valid,'warrior:999:same':valid,'notahero:2:short':valid,'warrior:2:bad':valid,'warrior:3:same':{falls:-1,ms:0}}}))).toEqual({[id]:valid});
  expect(readReplayRecords('broken')).toEqual({});
});
