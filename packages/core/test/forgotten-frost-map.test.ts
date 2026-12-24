import {describe,expect,it} from 'vitest';
import {FROST_MOUNTAINS_MAP as map,type FrostMountainsGate} from '../src/forgottenFrostMountainsMap';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
import {regionProjection,regionTileCenter,regionClientTile} from '../../debug-view/src/forgottenMapProjection';
const dirs=[[0,1],[0,-1],[1,0],[-1,0]] as const;
const bits=['lowerPermit','highPermit','secret','boss'] as const;
const all=new Set<FrostMountainsGate>(bits);
const grid=(gates:ReadonlySet<FrostMountainsGate>)=>({width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)});
const key=(p:{x:number;y:number})=>p.x+','+p.y;
const refs=[...map.objects,...map.sites,...map.spawns];
describe('locked Frost Mountains data geometry',()=>{
 it('every selectable tile belongs to home component for every gate bitset',()=>{
  expect(map.ready).toBe(false);const counts:number[]=[];
  for(let mask=0;mask<16;mask++){const gates=new Set(bits.filter((_,i)=>mask&(1<<i))),visited=new Set([key(map.home)]),queue=[map.home];
   for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of dirs){const q={x:p.x+dx,y:p.y+dy};if(!visited.has(key(q))&&map.walkable(q,gates)){visited.add(key(q));queue.push(q);}}}
   let n=0;for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++)if(map.walkable({x,y},gates)){expect(visited.has(key({x,y}))).toBe(true);n++;}
   expect(queue.length).toBe(n);counts.push(n);
  }
  expect(counts).toEqual([452,736,452,1102,452,761,452,1127,452,736,452,1153,452,761,452,1178]);
 });
 it('actual path and bridge links, unique namespaced POIs, gate and alternate routes',()=>{
  expect(new Set(refs.map(x=>x.id)).size).toBe(refs.length);expect(refs.every(x=>x.id.startsWith('frost:'))).toBe(true);
  for(const o of refs){const approach='kind'in o&&o.kind==='bastion'?dirs.some(([dx,dy])=>map.walkable({x:o.p.x+dx,y:o.p.y+dy},all)):map.walkable(o.p,all);expect(approach).toBe(true);}
  const mission:[string,FrostMountainsGate[]][]=[['valleyCamp',[]],['supplyToken',[]],['keeper',[]],['mountainScout',['lowerPermit']],['climber',['lowerPermit']],['secretGate',['lowerPermit']],['cavernWarden',['lowerPermit','secret']],['secretChest',['lowerPermit','secret']],['keeper',['lowerPermit','secret']],['iceSeal',['lowerPermit','secret','highPermit']],['summitKeeper',['lowerPermit','secret','highPermit']],['guardian',['lowerPermit','secret','highPermit']],['bossGate',['lowerPermit','secret','highPermit']],['frostDragon',['lowerPermit','secret','highPermit','boss']],['keeper',['lowerPermit','secret','highPermit','boss']]];
  let hero={...map.home};const distances:number[]=[];for(const [id,gates] of mission){const o=refs.find(x=>x.id==='frost:'+id)!;expect(o).toBeDefined();const g=grid(new Set(gates)),path=flGridPath(g,hero,o.p,1);expect(path.length>0||flGridDistance(hero,o.p)<=1).toBe(true);for(const p of path){expect(g.walkable(p)&&flGridDistance(hero,p)===1).toBe(true);hero=p;}distances.push(path.length);}
  expect(distances).toEqual([11,18,29,27,11,4,5,0,35,44,18,4,1,4,61]);
  expect(map.walkable({x:19,y:24},new Set())).toBe(false);expect(map.walkable({x:13,y:14},new Set(['lowerPermit']))).toBe(false);
  expect(map.walkable({x:41,y:7},new Set(['lowerPermit','highPermit']))).toBe(false);expect(map.walkable({x:9,y:20},new Set(['lowerPermit','highPermit']))).toBe(false);
  let bridge=0,arms=0;for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};if(map.terrain(p)!=='bridge')continue;bridge++;const links=map.bridgeLinks(p);expect(links.length).toBeGreaterThan(0);arms+=links.length;for(const [dx,dy,d] of [[0,1,'s'],[0,-1,'n'],[1,0,'e'],[-1,0,'w']] as const)expect(links.includes(d)).toBe(map.walkable({x:x+dx,y:y+dy},new Set()));}
  expect([bridge,arms]).toEqual([12,37]);
 });
 it('all map/minimap tile center taps invert across viewport sizes and fractional CSS bounds',()=>{
  let samples=0;for(let mask=0;mask<16;mask++)for(const [w,h] of [[320,210],[844,320],[104,104]])for(const mode of ['mini','map'] as const){const v=regionProjection(map,w,h,mode,map.home),r={left:2.3,top:4.1,width:w-.7,height:h-.8};for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y},c=regionTileCenter(v,p);const q=regionClientTile(v,r,r.left+c.x*r.width/w,r.top+c.y*r.height/h);if(q?.x!==x||q?.y!==y)throw Error('Projection mismatch '+JSON.stringify({mask,mode,p,q}));samples++;}}
  expect(samples).toBe(182400);
 });
});
