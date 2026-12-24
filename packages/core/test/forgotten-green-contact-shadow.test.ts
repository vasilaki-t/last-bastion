import {it,expect} from 'vitest';
import {FL_WIDTH,FL_HEIGHT,FL_HOME,FL_OBJECTS,flTerrain,flWalkable,flPath,newForgottenLands,serializeForgottenLands} from '../src/forgottenLands';
import {greenShadowProfile,greenContactShadowPlan,paintGreenContactShadows,type GreenContactShadow} from '../../debug-view/src/forgottenGreenContactShadow';
const names=['bastion','pine','oak','rock','hut','bridge','fountain','chest','hero','wolf','goblin','king','elder','smith','merchant','scout','miner','stall','tent','mine','flowers','mossCliff','shrub','arch','boar','spirit','brute','guardian','rootMonster','crate','ore','portal','firCluster','broadleaf','waterfall','watchtower'];
it('shadows preserve exact projected anchors, touch actual art baseline, cull outside viewport and skip bridge/waterfall/flowers',()=>{
 for(const name of names)for(const z of [14,26,95])for(const width of [z*.62,z*1.23,z*3.1]){
  const x=200,y=200,s=greenContactShadowPlan(name,x,y,z,width,640,480);if(greenShadowProfile(name)==='none'){expect(s).toBeNull();continue;}expect(s).not.toBeNull();const p=s!;
  expect([p.footX,p.footY]).toEqual([x,y]);expect(p.x).toBeGreaterThanOrEqual(x-width/2-z*.15);expect(p.x+p.w).toBeLessThanOrEqual(x+width/2+z*.15);
  const baseline=y+z*.25;expect(p.y).toBeLessThan(baseline);expect(p.y+p.h).toBeGreaterThan(baseline);
  expect(p.alpha).toBeGreaterThan(0);expect(p.alpha).toBeLessThan(1);
  expect(greenContactShadowPlan(name,-500,y,z,width,640,480)).toBeNull();expect(greenContactShadowPlan(name,x,1000,z,width,640,480)).toBeNull();
  expect(greenContactShadowPlan(name,x,y,z,width,640,480,.44)?.alpha).toBeCloseTo(p.alpha*.44,10);
 }
 expect(greenShadowProfile('bastion')).toBe('building');expect(greenShadowProfile('hero')).toBe('actor');expect(greenShadowProfile('pine')).toBe('plant');
 expect(greenContactShadowPlan('hero',NaN,20,30,40,320,200)).toBeNull();
});
it('one cached stamp draw per visible sprite, no per-frame gradient or extra shadow draws; performance proxy',()=>{
 const stamp={} as CanvasImageSource,counts:{w:number;draws:number;ms:number}[]=[];
 for(const [w,h,z] of [[320,560,26],[1280,590,95]]){
  const plans:GreenContactShadow[]=[];for(let i=0;i<150;i++){const x=(i%15-5)*z,y=(Math.floor(i/15)-2)*z*.73,p=greenContactShadowPlan(names[i%names.length],x,y,z,z*1.5,w,h);if(p)plans.push(p);}
  let draws=0,saves=0,restores=0;const c={globalAlpha:1,save(){saves++;},restore(){restores++;},drawImage(image:CanvasImageSource,x:number,y:number,ww:number,hh:number){if(image!==stamp||!Number.isFinite(x+y+ww+hh))throw Error('Unexpected shadow draw');draws++;}};
  const start=performance.now();for(let f=0;f<1000;f++)expect(paintGreenContactShadows(c,stamp,plans)).toBe(plans.length);const ms=performance.now()-start;
  expect(draws).toBe(plans.length*1000);expect(saves).toBe(1000);expect(restores).toBe(1000);expect(plans.length).toBeLessThan(150);counts.push({w,draws:plans.length,ms:Math.round(ms)});
 }
 console.log('1000 frame contact shadow proxy',counts);
});
it('lighting does not modify existing terrain cells, gate walkability, paths or serialized saves',()=>{
 const s=newForgottenLands(),points=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat(),terrain=points.map(flTerrain),states=Array.from({length:7},(_,quest)=>[false,true].map(secret=>({...s,quest,completed:quest===6,claimed:secret?['secretGate'] as typeof s.claimed:[]}))).flat(),walk=states.map(q=>points.map(p=>flWalkable(p,q))),targets=FL_OBJECTS.filter(o=>flWalkable(o.p,s)).map(o=>o.p),paths=targets.map(p=>flPath(s,FL_HOME,p)),save=serializeForgottenLands(s);
 for(const p of points)greenContactShadowPlan('rock',p.x*20,p.y*15,20,30,320,560);
 expect(points.map(flTerrain)).toEqual(terrain);expect(states.map(q=>points.map(p=>flWalkable(p,q)))).toEqual(walk);expect(targets.map(p=>flPath(s,FL_HOME,p))).toEqual(paths);expect(serializeForgottenLands(s)).toBe(save);
});
