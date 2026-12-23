import type {MapDef} from '@lb/content';
import {landAt,obstacles,KIND,type Game} from '@lb/core';
type Point={x:number;y:number};

/** Resolve ground clicks using the actual collision footprints. No change to engine movement/replay. */
export function groundTapGoal(map:MapDef,from:Point,requested:Point,radius:number,accept:(p:Point)=>boolean=()=>true):Point|null{
  if(![from.x,from.y,requested.x,requested.y,radius].every(Number.isFinite)||!landAt(map,requested.x,requested.y))return null;
  const half=map.size/2-1,padding=Math.max(0,radius)+.15;
  const clamp=(v:number)=>Math.max(-half,Math.min(half,v));
  const target={x:clamp(requested.x),y:clamp(requested.y)};
  // Only obstacles within a small radius of the destination matter here.
  const local=obstacles(map).filter(o=>Math.hypot(o.x-target.x,o.y-target.y)<=6+o.r+padding);
  const free=(p:Point)=>accept(p)&&Math.abs(p.x)<=half&&Math.abs(p.y)<=half&&landAt(map,p.x,p.y)&&
    local.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=o.r+padding);
  if(free(target))return target;
  const heading=Math.atan2(from.y-target.y,from.x-target.x);
  // Try the side facing the hero first and expand only as far as needed.
  for(let distance=.5;distance<=6;distance+=.5)for(let i=0;i<24;i++){
    const offset=i===0?0:(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
    const p={x:target.x+distance*Math.cos(heading+offset),y:target.y+distance*Math.sin(heading+offset)};
    if(free(p))return p;
  }
  return null;
}

export type FieldTap={point:Point;target?:{id:number;gen:number}};
/** Capture the actual hit when a world touch begins. The hero camera and foes
 * can both move before release; a ground tap remains the same world point. */
export function fieldTapAt(g:Game,point:Point):FieldTap{
 const w=g.w;let best=-1,bd=1.5;
 for(let i=0;i<w.n;i++)if(w.alive[i]&&w.kind[i]===KIND.enemy){
  const d=Math.hypot(w.x[i]-point.x,w.y[i]-point.y)-w.r[i];
  if(d<bd){bd=d;best=i;}
 }
 return {point:{...point},...(best>=0?{target:{id:best,gen:w.gen[best]}}:{})};
}
export function fieldTapTargetLive(g:Game,t:NonNullable<FieldTap['target']>){
 return !!g.w.alive[t.id]&&g.w.kind[t.id]===KIND.enemy&&g.w.gen[t.id]===t.gen;
}
