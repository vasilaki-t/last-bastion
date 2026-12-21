import {expect,it} from 'vitest';
import {FIFTH_TOTAL,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {fifthEnding} from '../../debug-view/src/fifthEnding';
const checkpoint:FifthCheckpoint={version:1,hero:'mage',seed:42,stage:FIFTH_TOTAL,smith:false,healer:false};
it('recalls only completed obligations, respecting the real convoy aid and standard old saves',()=>{
 expect(fifthEnding({...checkpoint,stage:FIFTH_TOTAL-1})).toBeNull();
 expect(fifthEnding(checkpoint)).toEqual({rescued:'none',helped:null,effects:[]});
 const incoming={...checkpoint,smith:true,healer:true,path:'sheltered' as const,stars:[7,17,18,6,7]};
 const before=JSON.stringify(incoming);
 expect(fifthEnding(incoming)).toEqual({rescued:'both',helped:'healer',effects:['beacon','reserve','anchor']});
 expect(fifthEnding({...incoming,path:'short'})?.helped).toBe('smith');
 expect(JSON.stringify(incoming)).toBe(before);
});
