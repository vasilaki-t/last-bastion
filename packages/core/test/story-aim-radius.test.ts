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

import { Game } from '../src/index';
it('uses the live mode-specific radius so expedition targeting shows its actual larger damage zone',()=>{
  for(const expedition of [false,true]){
    const g=new Game(51,'mirra',undefined,expedition?{expedition:{id:'aimcheck22',bonus:[{str:0,agi:0,int:0}]}}:{});
    g.hero.skills.W=1;
    const a=g.ability('W')!,r=storyClusterRadius(a,1);
    expect(r).toBe(expedition?5.6:4.7);
    const h=g.heroId,x=g.w.x[h]+3,y=g.w.y[h]-2;
    expect(g.cast('W',x,y)).toBe(true);
    expect(g.debugShapes().zones).toContainEqual({x,y,r});
  }
});
