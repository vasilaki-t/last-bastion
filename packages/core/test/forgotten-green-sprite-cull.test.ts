import {describe,expect,it} from 'vitest';
import {greenSpriteVisible} from '../../debug-view/src/forgottenGreenSpriteCull';
describe('Green world viewport cull',()=>{
 it('only removes rectangles with zero intersection; partial tall and flipped sprites stay visible',()=>{
  const w=320,h=460;
  for(const x of [-600,-100,-5,0,50,319,320,600])for(const y of [-600,-300,-5,0,50,459,460,700])for(const sw of [1,40,120])for(const sh of [1,40,210]){
   const area=Math.max(0,Math.min(w,x+sw)-Math.max(0,x))*Math.max(0,Math.min(h,y+sh)-Math.max(0,y));
   expect(greenSpriteVisible(x,y,sw,sh,w,h)).toBe(area>0);
  }
  expect(greenSpriteVisible(115,-130,70,140,w,h)).toBe(true);
 });
});
