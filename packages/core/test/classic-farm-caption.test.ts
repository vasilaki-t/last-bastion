import {describe,it,expect} from 'vitest';
import {classicFarmCaption} from '../../debug-view/src/classicFarmArt';
describe('classic 2D farm caption',()=>{
 it('keeps narrow portrait combat caption clear of the open upper farm panel and legible at low zoom',()=>{
  const a=classicFarmCaption(5,8,320,768,true);expect(a.offset).toBeGreaterThan(5);expect(a.font*8).toBeGreaterThanOrEqual(12);expect(a.stroke*8).toBeGreaterThanOrEqual(1.8);
  expect(classicFarmCaption(5,8,320,768,false).offset).toBe(-6);
  expect(classicFarmCaption(5,8,393,852,true).offset).toBe(-6);
  expect(classicFarmCaption(5,8,320,420,true).offset).toBe(-6);
 });
});
