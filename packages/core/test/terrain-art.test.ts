/// <reference lib="dom" />
import {expect,it,vi} from 'vitest';
import {maps,chapters} from '@lb/content';
import {drawStoryGround,drawFountain2d} from '../../debug-view/src/storyTerrain2d';
it('all six map textures are cached and actual plaza and healing radius remain unchanged',()=>{
 let tiles=0;
 const ctx=()=>new Proxy({}, {get:()=>()=>{},set:()=>true});
 vi.stubGlobal('document',{createElement:()=>{tiles++;return {width:0,height:0,getContext:()=>ctx()};}});
 vi.stubGlobal('DOMMatrix',class{scale(){return this;}});
 try{
  for(const ch of [...chapters,{map:'map6',theme:'swamp' as const}]){
   const m=maps[ch.map],arcs:number[][]=[],trans:number[][]=[],ops:string[]=[];
   const c=new Proxy({}, {get:(_,p)=>p==='createPattern'?()=>({setTransform:()=>{}}):p==='arc'?(...a:number[])=>arcs.push(a):p==='translate'?(...a:number[])=>trans.push(a):p==='lineTo'||p==='moveTo'?(...a:number[])=>ops.push(JSON.stringify(a)):()=>{},set:()=>true}) as CanvasRenderingContext2D;
   const before=tiles;drawStoryGround(c,m,ch.theme);expect(tiles-before).toBe(m.islands?1:3);expect(arcs.some(a=>a[0]===0&&a[1]===0&&a[2]===m.plazaRadius)).toBe(true);
   if(!m.islands)for(const gt of m.gates)for(const pt of gt.road)expect(ops).toContain(JSON.stringify(pt));
   const once=tiles;drawStoryGround(c,m,ch.theme);expect(tiles).toBe(once);
   drawFountain2d(c,m);expect(trans).toContainEqual([m.fountain.x,m.fountain.y]);expect(arcs.some(a=>a[0]===0&&a[1]===0&&a[2]===m.fountain.radius)).toBe(true);
  }
 }finally{vi.unstubAllGlobals();}
});
import {drawIslandArt2d} from '../../debug-view/src/storyTerrain2d';
it('sunken bridge boards are clipped to each real deck and shore follows the actual six ellipses',()=>{
 const m=maps.map6,ellipses:number[][]=[],rects:number[][]=[],translations:number[][]=[],rotations:number[]=[];
 const c=new Proxy({}, {get:(_,p)=>p==='ellipse'?(...a:number[])=>ellipses.push(a):p==='rect'?(...a:number[])=>rects.push(a):p==='translate'?(...a:number[])=>translations.push(a):p==='rotate'?(x:number)=>rotations.push(x):()=>{},set:()=>true}) as CanvasRenderingContext2D;
 drawIslandArt2d(c,m);
 expect(m.islands).toHaveLength(6);expect(m.bridges).toHaveLength(6);
 for(const i of m.islands!)expect(ellipses.some(e=>e[0]===i.x&&e[1]===i.y&&e[2]===i.rx&&e[3]===i.ry)).toBe(true);
 for(const [i,b] of m.bridges!.entries()){expect(translations[i]).toEqual(b.from);expect(rotations[i]).toBeCloseTo(Math.atan2(b.to[1]-b.from[1],b.to[0]-b.from[0]));expect(rects[i]).toEqual([0,-b.width/2,Math.hypot(b.to[0]-b.from[0],b.to[1]-b.from[1]),b.width]);}
});
