import {it,expect} from 'vitest';
import {maps} from '@lb/content';
import {housePos} from '../src/props';
import {classicShopLabel,drawClassicShopLabel} from '../../debug-view/src/classicShopLabel';
it('every real shop label fits the actual service disc and is separated from the house on all native zoom scales',()=>{
 for(const map of Object.values(maps))for(const s of map.shops)for(const scale of [2.4,6,8,9.825,16,32]){
  const p=classicShopLabel(s,scale),house=housePos(s);
  expect(Math.hypot(p.x-s.x,p.y-s.y)).toBeCloseTo(s.radius*.28);
  expect(Math.hypot(p.x-house.x,p.y-house.y)).toBeGreaterThan(Math.hypot(s.x-house.x,s.y-house.y));
  for(const x of [-p.halfWidth,p.halfWidth])for(const y of [-p.halfHeight,p.halfHeight])expect(Math.hypot(p.x+x-s.x,p.y+y-s.y)).toBeLessThan(s.radius);
  if(scale>=8)expect(p.font*scale).toBeGreaterThanOrEqual(11);
  let box:number[]=[],pin:number[]=[],text:number[]=[],saved=0;
  const c={save:()=>saved++,restore:()=>saved--,measureText:()=>({width:1000}),beginPath:()=>{},moveTo:()=>{},lineTo:()=>{},stroke:()=>{},fill:()=>{},roundRect:(...a:number[])=>{box=a},arc:(...a:number[])=>{pin=a},fillText:(_:string,...a:number[])=>{text=a}} as unknown as CanvasRenderingContext2D;
  drawClassicShopLabel(c,s,'A deliberately long label',scale);expect(saved).toBe(0);expect(pin.slice(0,2)).toEqual([s.x,s.y]);expect(text.slice(0,2)).toEqual([p.x,p.y]);expect(box[2]).toBeLessThanOrEqual(p.halfWidth*2);box=[];pin=[];text=[];drawClassicShopLabel(c,s,'Hidden',scale,{left:p.x,top:p.y-1,right:p.x+10,bottom:p.y+1});expect(saved).toBe(0);expect(box).toEqual([]);expect(pin).toEqual([]);expect(text).toEqual([]);
 }
});
