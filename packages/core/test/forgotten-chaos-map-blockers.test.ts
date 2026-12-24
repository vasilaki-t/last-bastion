import {it,expect} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {chaosRegionTileDecor,paintChaosMapBlocker} from '../../debug-view/src/forgottenChaosRenderData';
it('overview markers represent only real impassable fractured stones, inside each tile at mobile and desktop scales',()=>{
 const gates=new Set<ChaosLandsGate>(['rift','god']);let blockers=0;
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
  const p={x,y},d=chaosRegionTileDecor(p,gates);
  if(!d.trunk)continue;
  blockers++;expect(map.terrain(p)).toBe('forest');expect(map.walkable(p,gates)).toBe(false);expect(d.bridge).toEqual([]);
  for(const [w,h] of [[4.5,4.5],[6.43,6.43],[17.4,17.4]]){
   const r={x:x*w,y:y*h,w,h},points:number[][]=[];let fills=0,strokes=0;
   const c={fillStyle:'',strokeStyle:'',lineWidth:0,beginPath(){},moveTo(a:number,b:number){points.push([a,b]);},lineTo(a:number,b:number){points.push([a,b]);},closePath(){},fill(){fills++;},stroke(){strokes++;}};
   paintChaosMapBlocker(c,r);expect(points.length).toBe(3);expect(fills).toBe(1);expect(strokes).toBe(1);
   for(const [a,b] of points){expect(a-c.lineWidth/2).toBeGreaterThan(r.x);expect(a+c.lineWidth/2).toBeLessThan(r.x+w);expect(b-c.lineWidth/2).toBeGreaterThan(r.y);expect(b+c.lineWidth/2).toBeLessThan(r.y+h);}
  }
 }
 expect(blockers).toBe(56);
 expect(chaosRegionTileDecor({x:25,y:24},gates).trunk).toBe(true);
 expect(chaosRegionTileDecor({x:24,y:24},gates).trunk).toBe(false);
 expect(map.walkable({x:24,y:24},gates)).toBe(true);
});
