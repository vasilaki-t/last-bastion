import {expect,it} from 'vitest';
import {Game} from '../src';
import {sunkenKeep} from '@lb/content';
import {storyMapPoint} from '../../debug-view/src/storyMinimap';
it('snaps to nearby mission diamonds in screen pixels, with ordinary map coordinates elsewhere',()=>{
 const marks=[{x:0,y:0,id:'wagon'},{x:8,y:0,id:'ward'}];
 expect(storyMapPoint(64,64,{top:24,left:20,width:80,height:80},160,marks)?.marker).toBe(marks[1]);
 expect(storyMapPoint(22,25,{top:24,left:20,width:80,height:80},160,marks)).toEqual({x:-76,y:-78,marker:null});
 expect(storyMapPoint(0,0,{top:0,left:0,width:0,height:10},100,marks)).toBeNull();
});
it('exposes a dry route without changing movement state or mutating waypoints',()=>{
 const g=new Game(8,'warrior',undefined,{storyMap:sunkenKeep}),h=g.heroId;
 const to=sunkenKeep.islands![1];
 g.push({t:'moveTo',x:to.x,y:to.y});g.step();
 const path=g.displayedHeroRoute();
 expect(path.at(-1)).toMatchObject({x:to.x,y:to.y});
 const from=g.w.x[h];(path[0] as {x:number}).x=900;
 expect(g.displayedHeroRoute()[0].x).not.toBe(900);
 g.step();
 expect(g.w.x[h]).not.toBe(from);
 g.push({t:'move',dx:0,dy:-1});g.step();
 expect(g.displayedHeroRoute()).toEqual([]);
});
