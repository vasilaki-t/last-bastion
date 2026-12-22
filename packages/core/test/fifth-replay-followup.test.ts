import {expect,it} from 'vitest';
import {fifthReplayFollowups,fifthReplayWithChoice,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const base:FifthCheckpoint={version:1,hero:'warrior',seed:17,stage:2,smith:true,healer:true,path:'sheltered'};
it('offers the just-used branch first and only valid alternatives',()=>{
 expect(fifthReplayFollowups(base)).toEqual(['sheltered','short']);
 expect(fifthReplayFollowups({...base,healer:false})).toEqual(['same']);
 expect(fifthReplayFollowups({...base,stage:17,tactic:'scouts'})).toEqual(['scouts','provisions']);
 expect(fifthReplayFollowups({...base,stage:17,tactic:'provisions'})).toEqual(['provisions','scouts']);
 expect(fifthReplayFollowups({...base,stage:19})).toEqual(['same','flank']);
 const alternate=fifthReplayFollowups(base)[1];
 expect(fifthReplayWithChoice(base,alternate)).toEqual({...base,path:'short'});
 expect(base.path).toBe('sheltered');
});
