import {content} from '@lb/content';
import {expect,it} from 'vitest';
import {storyClusterRadius,storyDirection} from '../../debug-view/src/storyAim';
it('shows the actual zone and delayed impact radii rather than the animation fallback',()=>{
 const a=content.heroes.mirra.abilities;
 expect(storyClusterRadius(a.find(i=>i.key==='W')!)).toBe(4.7);
 expect(storyClusterRadius(a.find(i=>i.key==='R')!)).toBe(5.2);
 expect(storyClusterRadius(a.find(i=>i.key==='Q')!)).toBeNull();
});
it('directional previews match volley angles, hook range and leveled blink distance',()=>{
 const abilities=(id:string,key:string)=>content.heroes[id].abilities.find(a=>a.key===key)!;
 expect(storyDirection(abilities('archer','Q'),1)).toEqual({range:11,halfAngle:50*Math.PI/360,halfWidth:.6});
 expect(storyDirection(abilities('roma','Q'),1)).toEqual({range:11,halfAngle:0,halfWidth:.8});
 expect(storyDirection(abilities('mage','E'),1)?.range).toBe(7);
 expect(storyDirection(abilities('mage','E'),7)?.range).toBe(10);
 expect(storyDirection(abilities('mirra','R'),1)).toBeNull();
});
