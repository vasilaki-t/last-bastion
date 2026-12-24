import {describe,expect,it} from 'vitest';
import {classicPlazaStoneAt,CLASSIC_PLAZA_STONE_FRAGMENT} from '../../debug-view/src/classicPlazaArt';
import {maps} from '@lb/content';

describe('classic plaza static paving',()=>{
 it('keeps the angular cuts stable throughout each actual annulus',()=>{
  const before=JSON.stringify(maps);
  for(let ring=1;ring<9;ring++){
   for(let k=0;k<120;k++){
    const a=k/120*Math.PI*2+.017,r1=(ring+.09)*2.6,r2=(ring+.91)*2.6;
    const one=classicPlazaStoneAt(Math.cos(a)*r1,Math.sin(a)*r1),two=classicPlazaStoneAt(Math.cos(a)*r2,Math.sin(a)*r2);
    expect(one).toEqual(two);expect(one.n%2).toBe(0);expect(one.id).toBeGreaterThanOrEqual(0);expect(one.id).toBeLessThan(one.n);
   }
  }
  expect(JSON.stringify(maps)).toBe(before);
 });
 it('wraps exact negative-x seam consistently and stays static',()=>{
  for(let r=1;r<20;r+=.2){
   const a=classicPlazaStoneAt(-r,0),b=classicPlazaStoneAt(-r,-0);
   expect(a).toEqual(b);
  }
  expect(CLASSIC_PLAZA_STONE_FRAGMENT).not.toMatch(/uTime|texture2D|sampler|for\s*\(/);
 });
});
