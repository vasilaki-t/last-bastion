import {describe,it,expect} from 'vitest';
import {FL_OBJECTS,flTerrain,FL_WIDTH,FL_HEIGHT,newForgottenLands,flWalkable} from '../src/forgottenLands';
import {greenMeadowPlan,paintGreenMeadow} from '../../debug-view/src/forgottenGreenMeadow';
describe('Green meadow decoration',()=>{
 it('is deterministic and bounded inside actual grass, excluding every POI',()=>{
  const a=greenMeadowPlan();expect(a).toEqual(greenMeadowPlan());expect(a.length).toBeGreaterThan(120);expect(a.length).toBeLessThan(900);
  const s=newForgottenLands();
  for(const p of a){
   expect(p.x).toBeGreaterThanOrEqual(0);expect(p.x).toBeLessThan(FL_WIDTH);expect(p.y).toBeGreaterThanOrEqual(0);expect(p.y).toBeLessThan(FL_HEIGHT);
   expect(flTerrain(p)).toBe('grass');expect(FL_OBJECTS.some(o=>o.p.x===p.x&&o.p.y===p.y)).toBe(false);
   expect(p.u-p.rx).toBeGreaterThanOrEqual(0);expect(p.u+p.rx).toBeLessThanOrEqual(1);expect(p.v-p.ry).toBeGreaterThanOrEqual(0);expect(p.v+p.ry).toBeLessThanOrEqual(1);
  }
  const before=JSON.stringify(s),walk=Array.from({length:FL_WIDTH*FL_HEIGHT},(_,i)=>flWalkable({x:i%FL_WIDTH,y:Math.floor(i/FL_WIDTH)},s));
  const c=new Proxy({},{get:()=>()=>{},set:()=>true}) as unknown as CanvasRenderingContext2D;paintGreenMeadow(c,36);
  expect(JSON.stringify(s)).toBe(before);expect(Array.from({length:FL_WIDTH*FL_HEIGHT},(_,i)=>flWalkable({x:i%FL_WIDTH,y:Math.floor(i/FL_WIDTH)},s))).toEqual(walk);
 });
});
