import {expect,it} from 'vitest';
import {FifthBattle,OASIS_REFUGE_STAGE,RESERVE_WATER_STAGE,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,stage:OASIS_REFUGE_STAGE,hero:'warrior',seed:42,smith:false,healer:false};
function first(stars:number[],start:number){
 const b=new FifthBattle({...p,stars}),g=b.g,w=g.w,h=g.heroId;
 for(const e of b.waveGuards)g.damage(e.id,1e6,h);
 w.x[h]=b.site!.x;w.y[h]=b.site!.y;w.hp[h]=w.maxHp[h]*start;
 for(let n=0;n<40&&b.wave===1;n++)b.update();
 expect(b.wave).toBe(2);
 return w.hp[h]/w.maxHp[h];
}
it('clearing the previous optional reserve improves only refuge healing without exceeding full health',()=>{
 expect(first([],0.35)).toBeCloseTo(0.60);
 expect(first([9],0.35)).toBeCloseTo(0.60);
 expect(first([RESERVE_WATER_STAGE],0.35)).toBeCloseTo(0.70);
 expect(first([RESERVE_WATER_STAGE],0.9)).toBeCloseTo(1);
});
