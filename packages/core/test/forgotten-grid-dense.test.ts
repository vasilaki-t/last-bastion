import {describe,it,expect} from 'vitest';
import {flGridPath as actual,type FlCombatGrid,type FlGridPoint} from '../src/forgottenRegionalCombat';
import {newForgottenLands,flWalkable,FL_WIDTH,FL_HEIGHT} from '../src/forgottenLands';
import {DEAD_FOREST_MAP,type DeadForestGate} from '../src/forgottenDeadForestMap';

const DIRS=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
const inBounds=(g:FlCombatGrid,p:FlGridPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<g.width&&p.y<g.height;
const walk=(g:FlCombatGrid,p:FlGridPoint)=>inBounds(g,p)&&g.walkable(p);
const flGridDistance=(a:FlGridPoint,b:FlGridPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function combatTiles(g:FlCombatGrid,to:FlGridPoint,range:number){const key=(p:FlGridPoint)=>p.y*g.width+p.x,seen=new Set<number>();if(!walk(g,to))return seen;const queue=[{p:to,d:0}];seen.add(key(to));for(let i=0;i<queue.length;i++){const {p,d}=queue[i];if(d>=range)continue;for(const v of DIRS){const n={x:p.x+v.x,y:p.y+v.y},k=key(n);if(!seen.has(k)&&walk(g,n)){seen.add(k);queue.push({p:n,d:d+1});}}}return seen;}
function baseline(g:FlCombatGrid,from:FlGridPoint,to:FlGridPoint,range=0,combat=false):FlGridPoint[]{if(!inBounds(g,from)||!inBounds(g,to)||!Number.isInteger(range)||range<0)return [];const key=(p:FlGridPoint)=>p.y*g.width+p.x,start=key(from),prev=new Map<number,number>(),seen=new Set([start]),queue=[from];let end:number|undefined;const tiles=combat?combatTiles(g,to,range):null;for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(tiles?tiles.has(k):flGridDistance(p,to)<=range){end=k;break;}for(const d of DIRS){const n={x:p.x+d.x,y:p.y+d.y},j=key(n);if(!seen.has(j)&&walk(g,n)){seen.add(j);prev.set(j,k);queue.push(n);}}}const path:FlGridPoint[]=[];while(end!==undefined&&end!==start){path.push({x:end%g.width,y:Math.floor(end/g.width)});end=prev.get(end);}return path.reverse();}

// Frozen #181 reference algorithm for deterministic regression.
describe('dense grid search equivalence',()=>{
 it('preserves exact routes across real Green and Dead Forest gate states, including disconnected goals and ties',()=>{
  const green=newForgottenLands();
  const grids:FlCombatGrid[]=[];
  for(const [quest,completed,secret] of [[0,false,false],[3,false,false],[4,false,true],[6,true,true]] as const){
   const s={...green,quest,completed,claimed:secret?['secretGate' as const]:[]};
   grids.push({width:FL_WIDTH,height:FL_HEIGHT,walkable:p=>flWalkable(p,s)});
  }
  for(const names of [[],['crypt'],['ent'],['crypt','ent']] as DeadForestGate[][]){
   const gates=new Set(names);
   grids.push({width:DEAD_FOREST_MAP.width,height:DEAD_FOREST_MAP.height,walkable:p=>DEAD_FOREST_MAP.walkable(p,gates)});
  }
  let r=12345;const next=(n:number)=>(((r=(Math.imul(r,1664525)+1013904223)>>>0)>>>8)%n);
  let count=0;
  for(const g of grids){
   const point=():FlGridPoint=>({x:next(g.width),y:next(g.height)});
   // Pseudorandom deterministic points including blocked/border cells.
   for(let i=0;i<500;i++){
    const a=point(),b=point(),range=next(6),combat=next(7)%2===0;
    expect(actual(g,a,b,range,combat)).toEqual(baseline(g,a,b,range,combat));count++;
   }
  }
  expect(count).toBe(4000);
 });
 it('does not reuse a path through a freshly closed gate, falls back for larger grids',()=>{
  let closed=false;const g={width:5,height:5,walkable:(p:FlGridPoint)=>!closed||p.x!==2};const a={x:1,y:1},b={x:3,y:1};
  expect(actual(g,a,b)).toEqual([{x:2,y:1},b]);closed=true;expect(actual(g,a,b)).toEqual([]);
  const large={width:200,height:100,walkable:()=>true};expect(actual(large,a,b)).toEqual(baseline(large,a,b));
 });
});
