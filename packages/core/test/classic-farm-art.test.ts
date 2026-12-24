import { afterEach, describe, expect, it, vi } from 'vitest';
import { farm, maps } from '@lb/content';
import { classicFarmArt, drawClassicFarm2d } from '../../debug-view/src/classicFarmArt';

afterEach(()=>vi.unstubAllGlobals());

describe('classic farm art uses the actual farm footprint',()=>{
 it('keeps every bed corner and wheat root inside the real radius and leaves a central aisle',()=>{
  const r=farm.radius,art=classicFarmArt(r);
  expect(art.beds).toHaveLength(6);expect(art.crops.length).toBeGreaterThan(40);
  for(const b of art.beds){
   expect(Math.hypot(b.halfWidth,Math.abs(b.y)+b.depth/2)).toBeLessThanOrEqual(r*.9+1e-8);
   expect(Math.abs(b.y)-b.depth/2).toBeGreaterThanOrEqual(r*.35-1e-8);
  }
  for(const p of art.crops){
   expect(Math.hypot(p.x,p.y)+r*.055).toBeLessThanOrEqual(r*.9+1e-8);
   expect(Math.abs(p.y)).toBeGreaterThanOrEqual(r*.4-1e-8);
   expect(art.beds.some(b=>b.y===p.y&&Math.abs(p.x)<=b.halfWidth)).toBe(true);
  }
 });
 it('does not mutate authored map and farm data on repeat',()=>{
  const snapshot=JSON.stringify({farm,maps});
  for(let i=0;i<100;i++)expect(classicFarmArt(farm.radius)).toEqual(classicFarmArt(farm.radius));
  expect(JSON.stringify({farm,maps})).toBe(snapshot);
 });
 it('creates one texture and uses one centered draw per frame, including locked intensity',()=>{
  let alpha=1,draws=0,creates=0;
  const textureContext=new Proxy({}, {get:()=>()=>{},set:()=>true});
  const cv={width:0,height:0,getContext:()=>textureContext};
  vi.stubGlobal('document',{createElement:()=>{creates++;return cv;}});
  const target={
   save(){},restore(){},set globalAlpha(n:number){alpha=n;},
   drawImage(image:unknown,x:number,y:number,w:number,h:number){expect(image).toBe(cv);expect([x,y,w,h]).toEqual([24.9,12.9,10.2,10.2]);expect(alpha).toBe(draws%2?.42:1);draws++;}
  } as unknown as CanvasRenderingContext2D;
  for(let i=0;i<100;i++)drawClassicFarm2d(target,30,18,5.1,!!(i%2));
  expect(creates).toBe(1);expect(draws).toBe(100);
 });
});
