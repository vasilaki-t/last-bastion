import {it,expect} from 'vitest';
import {FL_WIDTH,FL_HEIGHT,FL_HOME,FL_OBJECTS,flTerrain,flWalkable,flPath,newForgottenLands,serializeForgottenLands,type FlPoint} from '../src/forgottenLands';
import {GREEN_WATER_SURFACES,GreenWaterClock,greenWaterGlint,paintGreenWaterSurface} from '../../debug-view/src/forgottenGreenWaterMotion';
function recording(){
 const curves:FlPoint[][]=[];let a={x:0,y:0},strokes=0,saves=0,restores=0;
 const ctx={strokeStyle:'',lineWidth:1,lineCap:'round' as CanvasLineCap,save(){saves++;},restore(){restores++;},beginPath(){},moveTo(x:number,y:number){a={x,y};},quadraticCurveTo(x:number,y:number,x1:number,y1:number){curves.push([a,{x,y},{x:x1,y:y1}]);},stroke(){strokes++;}};
 return {ctx,curves,counts:()=>({strokes,saves,restores})};
}
it('surface glints only on actual nonwalkable water cells, each phase curve stays within one tile and away from bank',()=>{
 const s=newForgottenLands(),seen=new Set<string>();let samples=0;
 for(const d of GREEN_WATER_SURFACES){const p=d.p,key=p.x+','+p.y;expect(seen.has(key)).toBe(false);seen.add(key);expect(flTerrain(p)).toBe('water');expect(flWalkable(p,s)).toBe(false);
  for(let t=0;t<=12000;t+=100){const g=greenWaterGlint(d,t);for(const q of [g.a,g.b,g.c]){expect(q.x>=p.x+d.left&&q.x<=p.x+d.right&&q.y>=p.y+d.top&&q.y<=p.y+d.bottom).toBe(true);samples++;} }
  const a=greenWaterGlint(d,0),b=greenWaterGlint(d,12000);expect(a.a.x).toBeCloseTo(b.a.x,12);expect(a.a.y).toBeCloseTo(b.a.y,12);
 }
 expect(GREEN_WATER_SURFACES.length).toBeGreaterThan(50);expect(samples).toBe(GREEN_WATER_SURFACES.length*121*3);console.log('Water surface descriptors/geometry samples',GREEN_WATER_SURFACES.length,samples);
});
it('clock freezes for pause/panel/reduced/hidden and never catches up a long inactive gap',()=>{
 const c=new GreenWaterClock();expect(c.sample(0,false)).toBe(0);expect(c.sample(135,false)).toBe(135);expect(c.sample(270,false)).toBe(270);expect(c.sample(500,true)).toBe(270);expect(c.sample(50000,true)).toBe(270);expect(c.sample(60000,false)).toBe(270);expect(c.sample(60135,false)).toBe(405);expect(c.sample(100000,false)).toBe(605);c.reset();expect(c.sample(200000,false)).toBe(0);
});
it('visible-cell culling, two strokes maximum, reduced motion and no visible water cost zero strokes; no gameplay changes',()=>{
 const s=newForgottenLands(),save=serializeForgottenLands(s),points=Array.from({length:FL_HEIGHT},(_,y)=>Array.from({length:FL_WIDTH},(_,x)=>({x,y}))).flat(),terrain=points.map(flTerrain),walk=Array.from({length:7},(_,quest)=>[false,true].map(secret=>({...s,quest,completed:quest===6,claimed:secret?['secretGate'] as typeof s.claimed:[]}))).flat(),walks=walk.map(st=>points.map(p=>flWalkable(p,st))),targets=FL_OBJECTS.filter(o=>flWalkable(o.p,s)).map(o=>o.p),paths=targets.map(p=>flPath(s,FL_HOME,p));
 const mobile={x:17.5,y:8.1,scale:27,scaleY:19.71,w:320,h:560},desktop={x:17.5,y:15.2,scale:95,scaleY:69.35,w:1280,h:590};const counts=[];
 for(const v of [mobile,desktop]){let max=0,maxStrokes=0;const start=performance.now();
  for(let i=0;i<1000;i++){const r=recording(),stats=paintGreenWaterSurface(r.ctx,v,i*16,false);max=Math.max(max,stats.glints);maxStrokes=Math.max(maxStrokes,stats.strokes);expect(stats.strokes).toBeLessThanOrEqual(2);expect(stats.visited).toBe(GREEN_WATER_SURFACES.length);expect(r.curves.length).toBe(stats.glints);for(const curve of r.curves)for(const point of curve){const p={x:Math.floor(v.x+point.x/v.scale),y:Math.floor(v.y+point.y/v.scaleY)};expect(flTerrain(p)).toBe('water');}}
  counts.push({w:v.w,maxGlints:max,maxStrokes,elapsedMs:Math.round(performance.now()-start)});expect(max).toBeGreaterThan(0);expect(max).toBeLessThan(GREEN_WATER_SURFACES.length);
 }
 const reduced=recording(),empty=recording();expect(paintGreenWaterSurface(reduced.ctx,mobile,1000,true)).toEqual({visited:0,glints:0,strokes:0});expect(reduced.counts()).toEqual({strokes:0,saves:0,restores:0});
 expect(paintGreenWaterSurface(empty.ctx,{x:25,y:27,scale:30,scaleY:22,w:120,h:80},1000,false).strokes).toBe(0);expect(empty.counts()).toEqual({strokes:0,saves:0,restores:0});
 console.log('1000 frame proxy',counts);expect(points.map(flTerrain)).toEqual(terrain);expect(walk.map(st=>points.map(p=>flWalkable(p,st)))).toEqual(walks);expect(targets.map(p=>flPath(s,FL_HOME,p))).toEqual(paths);expect(serializeForgottenLands(s)).toBe(save);
});
