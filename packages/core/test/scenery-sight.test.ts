import {expect,it} from 'vitest';
import {sightFade,sightObstructed,SCENERY_SIGHT_GLSL,SCENERY_SIGHT_DISCARD} from '../../debug-view/src/scenerySight';
const actor={x:12,y:.55,z:12,radius:1.75,height:2.45},cam={x:120,y:138,z:120};
it('reveals roof and wall fragments along the real camera ray but preserves the foundation',()=>{
 const wall={x:15,y:4,z:15};
 expect(sightFade(wall,4,actor,cam)).toBeGreaterThan(.9);
 expect(sightFade(wall,.5,actor,cam)).toBe(0);
 expect(sightFade(wall,.72,actor,cam)).toBeGreaterThan(.2);
});
it('does not fade buildings behind, far to the side, far away, or when target is dead',()=>{
 for(const p of [{x:9,y:4,z:9},{x:17,y:4,z:7},{x:40,y:12,z:40}])expect(sightFade(p,p.y,actor,cam)).toBe(0);
 expect(sightFade({x:15,y:4,z:15},4,{...actor,radius:0},cam)).toBe(0);
});
it('camera direction matters and shader mask supports separate hero and enemy capsules',()=>{
 expect(sightFade({x:9,y:4,z:9},4,actor,{x:-120,y:138,z:-120})).toBeGreaterThan(.9);
 expect(SCENERY_SIGHT_GLSL).toContain('uEnemySight');
 expect(SCENERY_SIGHT_DISCARD).toContain('reveal*0.875');
});

it('smooth whole-structure fade is only enabled when a foreground height actually intersects the camera ray',()=>{
 const view={x:120/218.8,y:138/218.8,z:120/218.8},shop={x:15,z:15,radius:2.5,height:5.5};
 expect(sightObstructed(actor,view,shop)).toBe(true);
 expect(sightObstructed({...actor,x:21,z:21},view,shop)).toBe(false);
 expect(sightObstructed(actor,view,{...shop,x:17,z:6})).toBe(false);
 expect(sightObstructed(actor,view,{...shop,x:24,z:24,height:2})).toBe(false);
});
