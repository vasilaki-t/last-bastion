/** Shared deterministic terrain-bound combat primitives. No region state or unlock policy. */
export type FlGridPoint={x:number;y:number};
export type FlCombatGrid={readonly width:number;readonly height:number;walkable:(p:FlGridPoint)=>boolean};
const DIRS=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
const inBounds=(g:FlCombatGrid,p:FlGridPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<g.width&&p.y<g.height;
const walk=(g:FlCombatGrid,p:FlGridPoint)=>inBounds(g,p)&&g.walkable(p);
export const flGridDistance=(a:FlGridPoint,b:FlGridPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function combatTiles(g:FlCombatGrid,to:FlGridPoint,range:number){const key=(p:FlGridPoint)=>p.y*g.width+p.x,seen=new Set<number>();if(!walk(g,to))return seen;const queue=[{p:to,d:0}];seen.add(key(to));for(let i=0;i<queue.length;i++){const {p,d}=queue[i];if(d>=range)continue;for(const v of DIRS){const n={x:p.x+v.x,y:p.y+v.y},k=key(n);if(!seen.has(k)&&walk(g,n)){seen.add(k);queue.push({p:n,d:d+1});}}}return seen;}
export function flGridCombatReach(g:FlCombatGrid,from:FlGridPoint,to:FlGridPoint,range:number){const d=flGridDistance(from,to);if(!Number.isInteger(range)||range<0||d>range||!walk(g,from)||!walk(g,to))return false;return d<=1||combatTiles(g,to,range).has(from.y*g.width+from.x);}
function sparseGridPath(g:FlCombatGrid,from:FlGridPoint,to:FlGridPoint,range=0,combat=false):FlGridPoint[]{if(!inBounds(g,from)||!inBounds(g,to)||!Number.isInteger(range)||range<0)return [];const key=(p:FlGridPoint)=>p.y*g.width+p.x,start=key(from),prev=new Map<number,number>(),seen=new Set([start]),queue=[from];let end:number|undefined;const tiles=combat?combatTiles(g,to,range):null;for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(tiles?tiles.has(k):flGridDistance(p,to)<=range){end=k;break;}for(const d of DIRS){const n={x:p.x+d.x,y:p.y+d.y},j=key(n);if(!seen.has(j)&&walk(g,n)){seen.add(j);prev.set(j,k);queue.push(n);}}}const path:FlGridPoint[]=[];while(end!==undefined&&end!==start){path.push({x:end%g.width,y:Math.floor(end/g.width)});end=prev.get(end);}return path.reverse();}
/** Integer grids in the live regions are small. Dense search avoids allocating one
 * Map/Set entry and queue point per visited tile. Preserve DIRS order and exact
 * first-hit semantics; fall back for unusual external grids. No persistent cache
 * means a gate change or save restoration can never reuse a stale route. */
export function flGridPath(g:FlCombatGrid,from:FlGridPoint,to:FlGridPoint,range=0,combat=false):FlGridPoint[]{
 if(!inBounds(g,from)||!inBounds(g,to)||!Number.isInteger(range)||range<0)return [];
 const cells=g.width*g.height;
 if(!Number.isSafeInteger(g.width)||!Number.isSafeInteger(g.height)||cells>16384)return sparseGridPath(g,from,to,range,combat);
 const w=g.width,start=from.y*w+from.x,tiles=combat?combatTiles(g,to,range):null;
 const parents=new Int32Array(cells),queue=new Int32Array(cells);parents[start]=-1;queue[0]=start;
 let count=1,end=-1;
 for(let i=0;i<count;i++){
  const k=queue[i],x=k%w,y=Math.floor(k/w);
  if(tiles?tiles.has(k):Math.abs(x-to.x)+Math.abs(y-to.y)<=range){end=k;break;}
  for(const d of DIRS){
   const nx=x+d.x,ny=y+d.y,j=ny*w+nx;
   if(nx<0||ny<0||nx>=w||ny>=g.height||parents[j]||!g.walkable({x:nx,y:ny}))continue;
   parents[j]=k+1;queue[count++]=j;
  }
 }
 const path:FlGridPoint[]=[];
 while(end!==-1&&end!==start){path.push({x:end%w,y:Math.floor(end/w)});end=parents[end]-1;}
 return path.reverse();
}
export type FlMobRewardPolicy={crystals:number;souls:number;shards:number;unlockSlots?:number};
export function flResolveKillReward<S extends string>(mob:{xp:number;gold:number;stat:S},rule:FlMobRewardPolicy,earned:boolean){return {xp:mob.xp,gold:mob.gold,crystals:rule.crystals,souls:earned?rule.souls:0,shards:rule.shards,stat:earned?mob.stat:null,unlockSlots:rule.unlockSlots};}
