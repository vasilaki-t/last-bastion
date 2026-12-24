import {expect,it} from 'vitest';
import {healthHudModel} from '../../debug-view/src/forgottenHudStatus';
it('uses true clamped combat ratio and strict accessible color thresholds without changing raw HP',()=>{
 const cases:[[number,number],number,string][]=[[[100,100],1,'healthy'],[[61,100],.61,'healthy'],[[60,100],.6,'warning'],[[31,100],.31,'warning'],[[30,100],.3,'critical'],[[0,100],0,'critical'],[[-20,100],0,'critical'],[[150,100],1,'healthy'],[[25.5,100],.255,'critical'],[[NaN,100],0,'critical'],[[500,0],0,'critical']];
 for(const [[hp,max],ratio,tone] of cases){const m=healthHudModel(hp,max);expect(m.ratio).toBeCloseTo(ratio);expect(m.tone).toBe(tone);expect(m.value).toBeGreaterThanOrEqual(0);expect(m.value).toBeLessThanOrEqual(m.max);}
});
