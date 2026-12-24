import {it,expect} from 'vitest';
import {FL_WIDTH,FL_HEIGHT,FL_HOME,FL_OBJECTS,flTerrain,flWalkable,flPath,newForgottenLands,serializeForgottenLands,readForgottenLands,type FlPoint} from '../src/forgottenLands';
import {GREEN_SHORE_EDGES,greenShoreDepth,greenShoreLocal,paintGreenShoreline,type GreenShoreDirection} from '../../debug-view/src/forgottenGreenShoreline';
const dirs=[['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]] as const;
const key=(p:FlPoint)=>p.x+','+p.y;
function record(n:number){
 let path:FlPoint[]=[],clip:FlPoint[]|null=null;const clips:string[]=[],stack:(FlPoint[]|null)[]=[];let fills=0,strokes=0;
 const ctx={fillStyle:'',strokeStyle:'',globalAlpha:1,lineWidth:1,save(){stack.push(clip);},restore(){clip=stack.pop()!;},beginPath(){path=[];},moveTo(x:number,y:number){path.push({x,y});},lineTo(x:number,y:number){path.push({x,y});},closePath(){},clip(){clip=path.slice();const x=Math.floor(Math.min(...clip.map(q=>q.x))/n),y=Math.floor(Math.min(...clip.map(q=>q.y))/n);clips.push(key({x,y}));if(!clip.every(q=>q.x>=x*n&&q.x<=(x+1)*n&&q.y>=y*n&&q.y<=(y+1)*n))throw Error('Clip escaped water cell');},fill(){if(!clip)throw Error('Unclipped shore fill');fills++;},stroke(){if(!clip)throw Error('Unclipped foam stroke');strokes++;}};
 return {ctx,clips,counts:()=>({fills,strokes})};
}
it('derives every real water-to-dry cardinal bank, leaves bridges alone and clips the rocky/foam artwork into water',()=>{
 const expected:string[]=[];
 for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++){const p={x,y};if(flTerrain(p)!=='water')continue;for(const [d,dx,dy] of dirs){const q={x:x+dx,y:y+dy};if(q.x<0||q.x>=FL_WIDTH||q.y<0||q.y>=FL_HEIGHT)continue;const t=flTerrain(q);if(t!=='water'&&t!=='bridge')expected.push(key(p)+':'+d);}}
 expect(GREEN_SHORE_EDGES.map(e=>key(e.p)+':'+e.direction)).toEqual(expected);expect(new Set(expected).size).toBe(expected.length);
 const r=record(36);paintGreenShoreline(r.ctx,36);expect(r.clips).toEqual(GREEN_SHORE_EDGES.map(e=>key(e.p)));
 expect(r.counts().fills).toBeGreaterThan(1000);expect(r.counts().strokes).toBe(GREEN_SHORE_EDGES.length*3);
 const seen=new Set(r.clips),s=newForgottenLands();for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++)if(seen.has(key({x,y}))){expect(flTerrain({x,y})).toBe('water');expect(flWalkable({x,y},s)).toBe(false);}
 console.log('Exact water bank edges',expected.length,'water cells',seen.size,'draw ops',r.counts());
});
it('bank depth continuous along shared edge and shallow foam remains strictly inside water-side half',()=>{
 const byKey=new Map(GREEN_SHORE_EDGES.map(e=>[key(e.p)+':'+e.direction,e]));
 let continuity=0;
 for(const e of GREEN_SHORE_EDGES){const horizontal=e.direction==='n'||e.direction==='s',next={x:e.p.x+(horizontal?1:0),y:e.p.y+(horizontal?0:1)},neighbor=byKey.get(key(next)+':'+e.direction);
  if(neighbor){expect(greenShoreDepth(e,1)).toBeCloseTo(greenShoreDepth(neighbor,0),12);continuity++;}
  for(let i=0;i<=100;i++){const t=i/100,d=greenShoreDepth(e,t);expect(d>=.119&&d<=.261).toBe(true);const q=greenShoreLocal(e.direction,t,d+.075);expect(q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1).toBe(true);}
 }
 expect(continuity).toBeGreaterThan(50);
});
it('render-only shore treatment preserves every terrain cell, all gate-state walkability, paths and exact legacy save bytes',()=>{
 const fresh=newForgottenLands(),states=Array.from({length:7},(_,quest)=>[false,true].map(secret=>({...fresh,quest,completed:quest===6,claimed:secret?['secretGate'] as typeof fresh.claimed:[]}))).flat();
 const points=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat(),targets=FL_OBJECTS.filter(o=>flWalkable(o.p,fresh)).map(o=>o.p),terrain=points.map(flTerrain),walk=states.map(s=>points.map(p=>flWalkable(p,s))),paths=targets.map(p=>flPath(fresh,FL_HOME,p)),save=serializeForgottenLands(fresh);
 paintGreenShoreline(record(36).ctx,36);
 expect(points.map(flTerrain)).toEqual(terrain);expect(states.map(s=>points.map(p=>flWalkable(p,s)))).toEqual(walk);expect(targets.map(p=>flPath(fresh,FL_HOME,p))).toEqual(paths);expect(serializeForgottenLands(fresh)).toBe(save);expect(readForgottenLands(save)).toEqual(fresh);
});
