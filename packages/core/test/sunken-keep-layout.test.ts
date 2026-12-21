import { describe, expect, it } from 'vitest';
import map6 from '../../content/data/map6.json';

type Point=readonly [number,number];
const distance=(x:number,y:number,from:Point,to:Point)=>{
 const dx=to[0]-from[0],dy=to[1]-from[1];
 const t=Math.max(0,Math.min(1,((x-from[0])*dx+(y-from[1])*dy)/(dx*dx+dy*dy)));
 return Math.hypot(x-from[0]-t*dx,y-from[1]-t*dy);
};
const dry=(x:number,y:number)=>map6.islands.some(i=>((x-i.x)/i.rx)**2+((y-i.y)/i.ry)**2<=1) ||
 map6.bridges.some(b=>distance(x,y,[b.from[0],b.from[1]],[b.to[0],b.to[1]])<=b.width/2);
describe('Sunken Keep authored map layout',()=>{
 it('keeps every approach road on land or a bridge continuously',()=>{
  for(const gate of map6.gates)for(let i=1;i<gate.road.length;i++){
   const [ax,ay]=gate.road[i-1], [bx,by]=gate.road[i];
   for(let j=0;j<=60;j++)expect(dry(ax+(bx-ax)*j/60,ay+(by-ay)*j/60),gate.id).toBe(true);
  }
 });
 it('connects all islands with bridges and places key interactables on land',()=>{
  const start=[0,0], visited=new Set<string>(), stack=[start];
  while(stack.length){
   const [x,y]=stack.pop()!; const key=x+':'+y;
   if(visited.has(key)||!dry(x,y))continue;
   visited.add(key);
   stack.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  expect(dry(28,-24)).toBe(false);
  expect(map6.bridges.length).toBe(6);
  for(const p of [...map6.islands,map6.bastion,map6.heroSpawn,map6.fountain,map6.camp,...map6.shops,...map6.reserved]){
   expect(visited.has(p.x+':'+p.y),JSON.stringify(p)).toBe(true);
  }
 });
});
