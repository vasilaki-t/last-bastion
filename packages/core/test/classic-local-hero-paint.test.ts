import {describe,it,expect} from 'vitest';
import {localHeroPaintIndex} from '../../debug-view/src/battleArt2d';
describe('classic 2D crowded actor painter',()=>{
 it('paints each actor exactly once, preserves every other actor order and prioritizes only the local hero',()=>{
  for(const n of [1,2,5,27,100])for(let h=0;h<n;h++){
   const a=Array.from({length:n},(_,i)=>localHeroPaintIndex(i,n,h));
   expect(a.at(-1)).toBe(h);expect(new Set(a).size).toBe(n);
   expect(a.slice(0,-1)).toEqual(Array.from({length:n},(_,i)=>i).filter(i=>i!==h));
  }
  expect(localHeroPaintIndex(3,5,-1)).toBe(3);
 });
});
