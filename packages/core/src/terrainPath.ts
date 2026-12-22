import type {MapDef} from '@lb/content';
import {obstacles,landAt, type Obstacle} from './props';
type Point={x:number;y:number};
const cache=new WeakMap<MapDef,Obstacle[]>();
const buckets=new WeakMap<MapDef,Map<string,Obstacle[]>>();
const grids=new WeakMap<MapDef,Map<number,Map<string,boolean>>>();
function props(map:MapDef){let o=cache.get(map);if(!o){o=obstacles(map);cache.set(map,o);}return o;}
function segmentGap(a:Point,b:Point,o:Point){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(o.x-a.x-t*dx,o.y-a.y-t*dy);
}
/** Terrain path for new expedition orders. Exact collision geometry, deterministic grid detours.
 * Start points touching a tree may escape, but may never travel through its interior. */
export function terrainPath(map:MapDef,from:Point,to:Point,radius:number,allowIslands=false):Point[]{
 if(map.islands&&!allowIslands||![from.x,from.y,to.x,to.y,radius].every(Number.isFinite))return [];
 const obs=props(map),half=map.size/2-1,step=2,pad=Math.max(0,radius)+.04;
 let indexed=buckets.get(map);
 if(!indexed){indexed=new Map();for(const o of obs){const r=o.r+3;for(let x=Math.floor((o.x-r)/8);x<=Math.floor((o.x+r)/8);x++)for(let y=Math.floor((o.y-r)/8);y<=Math.floor((o.y+r)/8);y++){const k=x+','+y,l=indexed.get(k)??[];l.push(o);indexed.set(k,l);}}buckets.set(map,indexed);}
 const local=(a:Point,b:Point)=>{if(pad>3||Math.hypot(b.x-a.x,b.y-a.y)>9)return obs;const set=new Set<Obstacle>();for(let x=Math.floor(Math.min(a.x,b.x)/8);x<=Math.floor(Math.max(a.x,b.x)/8);x++)for(let y=Math.floor(Math.min(a.y,b.y)/8);y<=Math.floor(Math.max(a.y,b.y)/8);y++)for(const o of indexed!.get(x+','+y)??[])set.add(o);return set;};
 // Sub-half-metre concave water gaps at bridge joins can be skipped by the
 // old coarse segment sample. New island routes test at .1m, including the
 // first step, so a hero standing at the very edge can actually follow it.
 const dry=(a:Point,b:Point)=>{
  if(!map.islands)return true;
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.1));
  for(let i=1;i<=n;i++)if(!landAt(map,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true;
 };
 const pass=(a:Point,b:Point)=>dry(a,b)&&Array.from(local(a,b)).every(o=>segmentGap(a,b,o)>=o.r+pad-.001 ||
   (Math.hypot(a.x-o.x,a.y-o.y)<o.r+pad && (a.x-o.x)*(b.x-a.x)+(a.y-o.y)*(b.y-a.y)>=-1e-5 && Math.hypot(b.x-o.x,b.y-o.y)>=o.r+pad));
 const free=(p:Point)=>Math.abs(p.x)<=half&&Math.abs(p.y)<=half&&(!map.islands||landAt(map,p.x,p.y))&&Array.from(local(p,p)).every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=o.r+pad+.015);
 // Exact destination if possible. If clicked inside a wall, resolve to its nearest
 // walkable rim, not the closest coarse-grid node (which can miss the shop radius).
 if(!free(to)){
  const requested=to,heading=Math.atan2(from.y-to.y,from.x-to.x);let snapped:Point|undefined;
  for(let d=.25;d<=6&&!snapped;d+=.25)for(let k=0;k<24;k++){
   const a=heading+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/12,p={x:requested.x+d*Math.cos(a),y:requested.y+d*Math.sin(a)};
   if(free(p)){snapped=p;break;}
  }
  if(!snapped)return [];
  to=snapped;
 }
 if(pass(from,to))return [to];
 const cells=grids.get(map)??new Map<number,Map<string,boolean>>();grids.set(map,cells);
 const known=cells.get(pad)??new Map<string,boolean>();cells.set(pad,known);
 const key=(x:number,y:number)=>x+','+y;
 const open=(x:number,y:number)=>{const k=key(x,y),v=known.get(k);if(v!==undefined)return v;const a=Math.abs(x)<=half&&Math.abs(y)<=half&&(!map.islands||landAt(map,x,y))&&Array.from(local({x,y},{x,y})).every(o=>Math.hypot(x-o.x,y-o.y)>=o.r+pad);known.set(k,a);return a;};
 const nearby=(p:Point)=>{
  const a:Point[]=[];const x0=Math.round(p.x/step)*step,y0=Math.round(p.y/step)*step;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const x=x0+i*step,y=y0+j*step;if(open(x,y))a.push({x,y});}
  return a.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 };
 const starts=nearby(from).filter(p=>pass(from,p)).slice(0,5),ends=nearby(to).filter(p=>pass(p,to)).slice(0,5);
 if(!starts.length||!ends.length)return [];
 const endKeys=new Set(ends.map(p=>key(p.x,p.y)));
 type Node=Point&{g:number;f:number;prev?:Node};
 const frontier:Node[]=starts.map(p=>{const g=Math.hypot(p.x-from.x,p.y-from.y);return {...p,g,f:g+Math.hypot(p.x-to.x,p.y-to.y)};});
 const best=new Map(frontier.map(n=>[key(n.x,n.y),n.g]));
 let found:Node|undefined;
 for(let count=0;frontier.length&&count<6000;count++){
  let i=0;for(let j=1;j<frontier.length;j++)if(frontier[j].f<frontier[i].f)i=j;
  const n=frontier[i];frontier[i]=frontier[frontier.length-1];frontier.pop();
  if(n.g!==best.get(key(n.x,n.y)))continue;
  if(endKeys.has(key(n.x,n.y))){found=n;break;}
  for(let dx=-step;dx<=step;dx+=step)for(let dy=-step;dy<=step;dy+=step){
   if(!dx&&!dy)continue;const x=n.x+dx,y=n.y+dy,k=key(x,y),g=n.g+Math.hypot(dx,dy);
   if(g>=(best.get(k)??Infinity)||!open(x,y)||!pass(n,{x,y}))continue;
   best.set(k,g);frontier.push({x,y,g,f:g+Math.hypot(x-to.x,y-to.y),prev:n});
  }
 }
 if(!found)return [];
 const raw:Point[]=[to];for(let n:Node|undefined=found;n;n=n.prev)raw.unshift({x:n.x,y:n.y});
 const path:Point[]=[];let current=from;
 for(let i=0;i<raw.length;){let j=raw.length-1;while(j>i&&!pass(current,raw[j]))j--;current=raw[j];path.push(current);i=j+1;}
 return path;
}
