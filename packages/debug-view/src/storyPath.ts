import type {MapDef} from '@lb/content';
import {obstacles} from '@lb/core';
type Point={x:number;y:number};
type Circle=Point&{r:number};
function segmentGap(a:Point,b:Point,c:Point){
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(c.x-a.x-t*dx,c.y-a.y-t*dy);
}
/** Visibility detour local to a story objective. Islands keep their authored bridge routing. */
export function storyObjectivePath(map:MapDef,from:Point,to:Point,radius:number):Point[]|null{
  if(map.islands||![from.x,from.y,to.x,to.y,radius].every(Number.isFinite))return null;
  const padding=Math.max(0,radius)+.2,half=map.size/2-1;
  const local=obstacles(map).filter(o=>o.x>=Math.min(from.x,to.x)-14&&o.x<=Math.max(from.x,to.x)+14&&
    o.y>=Math.min(from.y,to.y)-14&&o.y<=Math.max(from.y,to.y)+14).map(o=>({x:o.x,y:o.y,r:o.r+padding}));
  const blockers=local.filter(o=>segmentGap(from,to,o)<o.r);
  if(!blockers.length||blockers.length>12)return null;
  const inside=(p:Point,o:Circle)=>Math.hypot(p.x-o.x,p.y-o.y)<o.r-1e-6;
  if(local.some(o=>inside(from,o)||inside(to,o)))return null;
  const points=[from,to];
  for(const o of blockers)for(let k=0;k<12;k++){
    const r=o.r+1.05,angle=k*Math.PI/6;
    const p={x:o.x+Math.cos(angle)*r,y:o.y+Math.sin(angle)*r};
    if(Math.abs(p.x)<=half&&Math.abs(p.y)<=half&&!local.some(o=>inside(p,o)))points.push(p);
  }
  const dist=points.map(()=>Infinity),prev=points.map(()=>-1),seen=new Set<number>();dist[0]=0;
  for(let i=0;i<points.length;i++){
    let a=-1;for(let j=0;j<dist.length;j++)if(!seen.has(j)&&dist[j]<(a<0?Infinity:dist[a]))a=j;
    if(a<0||a===1)break;
    seen.add(a);
    for(let j=1;j<points.length;j++){
      if(j===a||seen.has(j))continue;
      const x=points[a],y=points[j],cost=dist[a]+Math.hypot(x.x-y.x,x.y-y.y);
      if(cost<dist[j]&&!local.some(o=>segmentGap(x,y,o)<o.r)){dist[j]=cost;prev[j]=a;}
    }
  }
  if(prev[1]<0)return null;
  const path:Point[]=[];
  for(let n=1;n>0;n=prev[n])path.unshift(points[n]);
  return path;
}
