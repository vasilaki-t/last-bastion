import {it,expect} from 'vitest';
import {FL_WIDTH,FL_HEIGHT,FL_HOME,FL_OBJECTS,flTerrain,flWalkable,flPath,newForgottenLands,serializeForgottenLands,readForgottenLands,type FlPoint} from '../src/forgottenLands';
import {GREEN_HUB_PAVING,GREEN_HUB_VERGES,greenPavingOutline,paintGreenHubPaving,paintGreenHubVerge} from '../../debug-view/src/forgottenGreenHubPaving';
const key=(p:FlPoint)=>p.x+','+p.y;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]] as const;
type Rect={x:number;y:number;w:number;h:number};
function recording(n:number){
 let path:FlPoint[]=[],clip:FlPoint[]|null=null;const clips:FlPoint[][]=[],cells:string[]=[],paints:Rect[]=[],stack:(FlPoint[]|null)[]=[];
 const ctx={fillStyle:'',globalAlpha:1,save(){stack.push(clip);},restore(){clip=stack.pop()!;},beginPath(){path=[];},moveTo(x:number,y:number){path.push({x,y});},lineTo(x:number,y:number){path.push({x,y});},closePath(){},clip(){clip=path.slice();clips.push(clip);const x=Math.floor(Math.min(...clip.map(q=>q.x))/n),y=Math.floor(Math.min(...clip.map(q=>q.y))/n);cells.push(key({x,y}));if(!clip.every(q=>q.x>=x*n&&q.x<=(x+1)*n&&q.y>=y*n&&q.y<=(y+1)*n))throw Error('Clip escaped true tile');},fillRect(x:number,y:number,w:number,h:number){if(!clip)throw Error('Unclipped ground detail');paints.push({x,y,w,h});},ellipse(x:number,y:number,rx:number,ry:number){path=[{x:x-rx,y:y-ry},{x:x+rx,y:y+ry}];},fill(){if(!clip)throw Error('Unclipped ground detail');}};
 return {ctx,clips,cells,paints};
}
it('hub paving and low grass verges derive solely from existing map tiles, all detail clipped to each true tile',()=>{
 const paving=new Set(GREEN_HUB_PAVING.map(key)),verges=new Set(GREEN_HUB_VERGES.map(key));
 expect(paving.size).toBe(GREEN_HUB_PAVING.length);expect(verges.size).toBe(GREEN_HUB_VERGES.length);expect(paving.size).toBe(52);expect(verges.size).toBe(28);
 const hub=FL_OBJECTS.find(o=>o.id==='bastion')!.p,q=[hub],seen=new Set([key(hub)]);for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){const p={x:q[i].x+dx,y:q[i].y+dy},k=key(p);if(paving.has(k)&&!seen.has(k)){seen.add(k);q.push(p);}}expect(seen.size).toBe(paving.size);
 for(const p of GREEN_HUB_PAVING){expect(flTerrain(p)).toBe('road');const poly=greenPavingOutline(p);expect(poly).toHaveLength(8);expect(poly.every(v=>v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1)).toBe(true);}
 for(const p of GREEN_HUB_VERGES){expect(flTerrain(p)).toBe('grass');expect(paving.has(key(p))).toBe(false);expect(dirs.some(([dx,dy])=>paving.has(key({x:p.x+dx,y:p.y+dy})))).toBe(true);}
 const n=36,a=recording(n),b=recording(n);paintGreenHubPaving(a.ctx,n);paintGreenHubVerge(b.ctx,n);
 expect(a.cells).toEqual(GREEN_HUB_PAVING.map(key));expect(b.cells).toEqual(GREEN_HUB_VERGES.map(key));expect(a.paints.length).toBeGreaterThan(1000);
 for(let y=0;y<FL_HEIGHT;y++)for(let x=0;x<FL_WIDTH;x++){const p={x,y},t=flTerrain(p);if(t==='water'||t==='bridge'||t==='rock'||t==='cliff'||t==='ruin')expect(!paving.has(key(p))&&!verges.has(key(p))).toBe(true);}
 console.log('Actual hub road/grass clips',paving.size,verges.size,'paving paint ops',a.paints.length);
});
it('render helpers leave every terrain cell, gate-state walkability, existing path and save bytes unchanged',()=>{
 const fresh=newForgottenLands(),states=Array.from({length:7},(_,quest)=>[false,true].map(secret=>({...fresh,quest,completed:quest===6,claimed:secret?['secretGate'] as typeof fresh.claimed:[]}))).flat();
 const points=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat();
 const target=FL_OBJECTS.filter(o=>flWalkable(o.p,fresh)).map(o=>o.p);
 const terrain=points.map(flTerrain),walk=states.map(s=>points.map(p=>flWalkable(p,s))),paths=target.map(p=>flPath(fresh,FL_HOME,p)),save=serializeForgottenLands(fresh);
 const a=recording(36);paintGreenHubPaving(a.ctx,36);paintGreenHubVerge(a.ctx,36);
 expect(points.map(flTerrain)).toEqual(terrain);expect(states.map(s=>points.map(p=>flWalkable(p,s)))).toEqual(walk);expect(target.map(p=>flPath(fresh,FL_HOME,p))).toEqual(paths);expect(serializeForgottenLands(fresh)).toBe(save);expect(readForgottenLands(save)).toEqual(fresh);
});
