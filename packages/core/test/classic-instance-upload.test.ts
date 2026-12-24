import {describe,it,expect} from 'vitest';
import {markInstancePrefix} from '../../debug-view/src/classicInstanceUpload';
describe('classic instanced dynamic update ranges',()=>{
 it('skips empty buffers and marks the exact active prefix on regrowth',()=>{
  for(const size of [16,3]){
   const a={count:64,itemSize:size,version:0,updateRanges:[] as {start:number;count:number}[],clearUpdateRanges(){this.updateRanges=[];},addUpdateRange(start:number,count:number){this.updateRanges.push({start,count});},set needsUpdate(v:boolean){if(v)this.version++;}};
   const upload=(count:number)=>markInstancePrefix(a as unknown as Parameters<typeof markInstancePrefix>[0],count);
   upload(0);expect(a.version).toBe(0);expect(a.updateRanges).toEqual([]);
   upload(5);expect(a.version).toBe(1);expect(a.updateRanges).toEqual([{start:0,count:5*size}]);
   upload(2);expect(a.version).toBe(2);expect(a.updateRanges).toEqual([{start:0,count:2*size}]);
   upload(0);expect(a.version).toBe(2);
   upload(100);expect(a.version).toBe(3);expect(a.updateRanges).toEqual([{start:0,count:64*size}]);
  }
 });
});
