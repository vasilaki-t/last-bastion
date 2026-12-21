import {content} from '@lb/content';
import {expect,it} from 'vitest';
import {storyClusterRadius} from '../../debug-view/src/storyAim';
it('shows the actual zone and delayed impact radii rather than the animation fallback',()=>{
 const a=content.heroes.mirra.abilities;
 expect(storyClusterRadius(a.find(i=>i.key==='W')!)).toBe(4.7);
 expect(storyClusterRadius(a.find(i=>i.key==='R')!)).toBe(5.2);
 expect(storyClusterRadius(a.find(i=>i.key==='Q')!)).toBeNull();
});
