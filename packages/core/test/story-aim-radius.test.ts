import {content} from '@lb/content';
import {expect,it} from 'vitest';
import {aimOutline,aimTarget,storyClusterRadius,storyDirection,directionalImpact} from '../../debug-view/src/storyAim';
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
  for(const mode of ['legacy','campaign','expedition']){
    const g=new Game(51,'mirra',undefined,mode==='expedition'?{expedition:{id:'aimcheck22',bonus:[{str:0,agi:0,int:0}]}}:{campaignHeroTuning:mode==='campaign'});
    g.hero.skills.W=1;
    const a=g.ability('W')!,r=storyClusterRadius(a,1);
    expect(r).toBe(mode==='expedition'?5.6:mode==='campaign'?5.5:4.7);
    const h=g.heroId,x=g.w.x[h]+3,y=g.w.y[h]-2;
    expect(g.cast('W',x,y)).toBe(true);
    expect(g.debugShapes().zones).toContainEqual({x,y,r});
  }
});

it('constructs actual ground-plane boundaries for the 3D projection',()=>{
 const hero={x:2,y:-3},target={x:4,y:-3},a=content.heroes.archer.abilities.find(a=>a.key==='Q')!;
 const direction=storyDirection(a,1)!;
 const arc=aimOutline(hero,target,0,direction);
 expect(arc[0]).toEqual(hero);
 for(const p of arc.slice(1))expect(Math.hypot(p.x-hero.x,p.y-hero.y)).toBeCloseTo(11);
 expect(Math.atan2(arc[1].y-hero.y,arc[1].x-hero.x)).toBeCloseTo(-25*Math.PI/180);
 expect(Math.atan2(arc.at(-1)!.y-hero.y,arc.at(-1)!.x-hero.x)).toBeCloseTo(25*Math.PI/180);
 const circle=aimOutline(hero,target,5.6);
 expect(circle).toHaveLength(48);
 circle.forEach(p=>expect(Math.hypot(p.x-target.x,p.y-target.y)).toBeCloseTo(5.6));
 const strip=aimOutline(hero,target,0,{range:7,halfAngle:0,halfWidth:1.5});
 expect(strip).toEqual([{x:2,y:-1.5},{x:9,y:-1.5},{x:9,y:-4.5},{x:2,y:-4.5}]);
});

it('matches a moving caster and dragon placement at the map edge',()=>{
 const g=new Game(52,'mirra'),h=g.heroId;g.hero.skills.W=1;
 const destination={x:20,y:-10},a=g.ability('W')!,range=a.range!;
 const first=aimTarget({x:g.w.x[h],y:g.w.y[h]},destination,range);
 g.w.x[h]-=5;g.w.y[h]+=4;
 const next=aimTarget({x:g.w.x[h],y:g.w.y[h]},destination,range);
 expect(next).not.toEqual(first);
 expect(g.cast('W',destination.x,destination.y)).toBe(true);
 const z=g.debugShapes().zones.at(-1)!;
 expect(z.x).toBeCloseTo(next.x);expect(z.y).toBeCloseTo(next.y);
 const l=new Game(53,'lera'),lh=l.heroId,half=l.c.map.size/2-2;l.hero.skills.W=1;
 l.w.x[lh]=half-2;l.w.y[lh]=half-2;
 const p={x:half+30,y:half+30},q=aimTarget({x:l.w.x[lh],y:l.w.y[lh]},p,10,half);
 expect(l.cast('W',p.x,p.y)).toBe(true);
 expect(l.events).toContainEqual({t:'cast',key:'W',x:q.x,y:q.y});
 expect(q).toEqual({x:half,y:half});
});

it('shows leap and Vera charge secondary zones at actual modern landing, with map edge clamp',()=>{
 for(const [hero,key] of [['berserk','E'],['vera','R']] as const){
   const g=new Game(9,hero,undefined,{expedition:{id:'aimlanding',bonus:[{str:0,agi:0,int:0}],tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1}});
   const h=g.heroId,half=g.c.map.size/2-1;g.hero.skills[key]=1;g.mana=1e5;
   g.w.x[h]=half-2;g.w.y[h]=4;const from={x:g.w.x[h],y:g.w.y[h]},target={x:half+8,y:4};
   const a=g.ability(key)!,preview=directionalImpact(a,1,g.raidAim,from,target,half)!;
   expect(preview.x).toBe(half);expect(preview.y).toBe(4);
   expect(g.cast(key,target.x,target.y)).toBe(true);
   const actual=g.debugShapes().delayed[0];expect(actual.x).toBeCloseTo(preview.x);expect(actual.y).toBeCloseTo(preview.y);expect(actual.radius).toBeCloseTo(preview.r);
   expect(directionalImpact(a,1,false,from,target,half)).toEqual({...from,r:preview.r});
 }
});
