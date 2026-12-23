import {expect,it} from 'vitest';
import {storyChallengePlan} from '../../debug-view/src/storyChallenge';
import {academyCheckpoint} from '../../debug-view/src/academy';
import {type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const checkpoint:FifthCheckpoint={...academyCheckpoint('archer',3),stage:3,smith:true,healer:true,path:'sheltered'};
it('offers a genuinely different unplayed route, then marks coverage without duplicating stages',()=>{
 const normal={'archer:0:both':{falls:0,ms:10000},'archer:2:sheltered':{falls:0,ms:30000}};
 const plan=storyChallengePlan('archer',checkpoint,normal,{});
 expect(plan).toMatchObject({available:2,covered:1,cleanOriginal:2,next:{stage:2,choice:'short',reason:'alternate'}});
 expect(plan.next!.checkpoint.path).toBe('short');expect(checkpoint.path).toBe('sheltered');
 const done=storyChallengePlan('archer',checkpoint,normal,{'archer:2:short':{falls:0,ms:15000}});
 expect(done).toMatchObject({available:2,covered:2,cleanOriginal:2,cleanReplays:1,next:null});
});
it('does not invent unlocked replays for another hero or an incomplete tale',()=>{
 const normal={'warrior:2:short':{falls:1,ms:30000}};
 expect(storyChallengePlan('warrior',checkpoint,normal,{})).toMatchObject({available:0,next:null});
 expect(storyChallengePlan('archer',{...checkpoint,stage:2},normal,{})).toMatchObject({available:0,next:null});
 const incomplete=storyChallengePlan('archer',checkpoint,{'archer:2:short':{falls:1,ms:3000}}, {'archer:2:sheltered':{falls:2,ms:1000}});
 expect(incomplete.next).toMatchObject({stage:2,choice:'short',reason:'safer'});
});
