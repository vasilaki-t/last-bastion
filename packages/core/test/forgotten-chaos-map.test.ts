import {describe,expect,it} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {flGridPath,flGridDistance} from '../src/forgottenRegionalCombat';
import {regionProjection,regionTileCenter,regionClientTile} from '../../debug-view/src/forgottenMapProjection';
const dirs=[[0,1],[0,-1],[1,0],[-1,0]] as const;
const bits=['rift','god'] as const;
const all=new Set<ChaosLandsGate>(bits);
const grid=(gates:ReadonlySet<ChaosLandsGate>)=>({width:map.width,height:map.height,walkable:(p:{x:number;y:number})=>map.walkable(p,gates)});
const key=(p:{x:number;y:number})=>p.x+','+p.y;
const refs=[...map.objects,...map.sites,...map.spawns];
describe('locked Chaos Lands floating ruin geometry',()=>{
 it('all selectable cells connect to home for every rift/god gate bitset',()=>{
  expect(map.ready).toBe(false);const counts:number[]=[];
  for(let mask=0;mask<4;mask++){const gates=new Set(bits.filter((_,i)=>mask&(1<<i))),visited=new Set([key(map.home)]),queue=[map.home];
   for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of dirs){const q={x:p.x+dx,y:p.y+dy};if(!visited.has(key(q))&&map.walkable(q,gates)){visited.add(key(q));queue.push(q);}}}
   let n=0;for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++)if(map.walkable({x,y},gates)){expect(visited.has(key({x,y}))).toBe(true);n++;}
   expect(queue.length).toBe(n);counts.push(n);
  }
  expect(counts).toEqual([948,1021,1057,1130]);
 });
 it('real paths through every proposed story target and optional rift, unique namespaced POIs, no gate bypass',()=>{
  expect(new Set(refs.map(x=>x.id)).size).toBe(refs.length);expect(refs.every(x=>x.id.startsWith('chaos:'))).toBe(true);
  for(const o of refs){const approach='kind'in o&&o.kind==='bastion'?dirs.some(([dx,dy])=>map.walkable({x:o.p.x+dx,y:o.p.y+dy},all)):map.walkable(o.p,all);expect(approach).toBe(true);}
  const mission:[string,ChaosLandsGate[]][]=[['keeper',[]],['shatteredCamp',[]],['lostArchivist',[]],['keeper',[]],['memoryRuins',[]],['riftAnchor1',[]],['timeSpire',[]],['riftAnchor2',[]],['matterFracture',[]],['riftAnchor3',[]],['keeper',[]],['riftRuins',[]],['secretGate',[]],['riftWarden',['rift']],['secretChest',['rift']],['chaosRelic',['rift']],['chaosSanctum',['rift']],['guardian',['rift']],['keeper',['rift']],['bossGate',['rift']],['chaosGod',['rift','god']],['keeper',['rift','god']]];
  let hero={...map.home};const distances:number[]=[];for(const [id,gates] of mission){const o=refs.find(x=>x.id==='chaos:'+id)!;expect(o).toBeDefined();const g=grid(new Set(gates)),path=flGridPath(g,hero,o.p,1);expect(path.length>0||flGridDistance(hero,o.p)<=1).toBe(true);for(const p of path){expect(g.walkable(p)&&flGridDistance(hero,p)===1).toBe(true);hero=p;}distances.push(path.length);}
  expect(distances).toEqual([2,16,11,23,25,2,17,1,46,1,34,19,1,7,0,47,7,0,25,26,8,34]);
  expect(map.walkable({x:13,y:31},new Set())).toBe(false);expect(map.walkable({x:45,y:13},new Set())).toBe(false);
  expect(map.walkable({x:8,y:31},new Set(['god']))).toBe(false);expect(map.walkable({x:47,y:7},new Set(['rift']))).toBe(false);
  for(let y=4;y<=12;y++)for(let x=41;x<=52;x++){expect(map.walkable({x,y},new Set(['god']))).toBe(true);expect(map.walkable({x,y},new Set(['rift']))).toBe(false);}
  let bridge=0,arms=0;for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y};if(map.terrain(p)!=='bridge')continue;bridge++;const links=map.bridgeLinks(p);expect(links.length).toBeGreaterThan(0);arms+=links.length;for(const [dx,dy,d] of [[0,1,'s'],[0,-1,'n'],[1,0,'e'],[-1,0,'w']] as const)expect(links.includes(d)).toBe(map.walkable({x:x+dx,y:y+dy},new Set()));}
  expect([bridge,arms]).toEqual([53,145]);
 });
 it('map/minimap inverse clicks across five viewport sizes and fractional CSS bounds',()=>{
  let samples=0;for(let mask=0;mask<4;mask++)for(const [w,h] of [[320,210],[393,244],[844,320],[1280,720],[104,104]])for(const mode of ['mini','map'] as const){const v=regionProjection(map,w,h,mode,map.home),r={left:2.3,top:4.1,width:w-.7,height:h-.8};for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){const p={x,y},c=regionTileCenter(v,p);const q=regionClientTile(v,r,r.left+c.x*r.width/w,r.top+c.y*r.height/h);if(q?.x!==x||q?.y!==y)throw Error('Projection mismatch '+JSON.stringify({mask,mode,p,q}));samples++;}}
  expect(samples).toBe(97440);
 });
});
