import {content,sunkenKeep} from '@lb/content';
import {Game} from '../src';
import {expect,it} from 'vitest';
import {storyObjectivePath} from '../../debug-view/src/storyPath';
it('takes a real clear detour around the Bastion without changing the hero’s speed',()=>{
 const g=new Game(2,'warrior');
 const w=g.w,h=g.heroId;
 w.x[h]=-12;w.y[h]=0;
 const before=w.speed[h],dest={x:14,y:0};
 const path=storyObjectivePath(g.c.map,{x:w.x[h],y:w.y[h]},dest,w.r[h])!;
 expect(path.length).toBeGreaterThan(1);
 expect(path.at(-1)).toEqual(dest);
 expect(g.displayedHeroRoute()).toEqual([]);
 g.guideSoloPath(path);g.run(360);
 expect(Math.hypot(w.x[h]-dest.x,w.y[h]-dest.y)).toBeLessThan(.5);
 expect(w.speed[h]).toBe(before);
});
it('leaves ordinary straight paths and the authored island bridges alone',()=>{
 expect(storyObjectivePath(content.map,{x:8,y:0},{x:17,y:0},.7)).toBeNull();
 expect(storyObjectivePath(sunkenKeep,{x:2,y:-10},{x:-53,y:12},.7)).toBeNull();
});
