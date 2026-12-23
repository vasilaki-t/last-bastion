import type {MapDef} from '@lb/content';
import {landAt,obstacles} from './props';
import {terrainPath} from './terrainPath';
export const RECON_REQUIRED=3,RECON_RADIUS=2.75,RECON_SECONDS=2;
export type ReconPoint={gate:number;id:string;x:number;y:number};
export type ReconStatus=ReconPoint&{captured:boolean;progress:number};
const cache=new WeakMap<MapDef,ReconPoint[]>();
/** One actual dry, reachable road position per gate; deterministic shared geometry. */
export function reconPoints(map:MapDef):readonly ReconPoint[]{
 const prior=cache.get(map);if(prior)return prior;
 const props=obstacles(map),points:ReconPoint[]=[];
 for(const [gate,def] of map.gates.entries()){
  const road=def.road;if(!road||road.length<2)continue;
  const sample=(distance:number)=>{
   let rest=distance;
   for(let i=road.length-1;i>0;i--){const [x,y]=road[i],[px,py]=road[i-1],len=Math.hypot(px-x,py-y);if(len<.01)continue;if(rest<=len)return{x:x+(px-x)*rest/len,y:y+(py-y)*rest/len};rest-=len;}
   return{x:road[0][0],y:road[0][1]};
  };
  for(const d of [32,30,28,26,34,24,36,22,20,38,40]){
   const p=sample(d);
   if(!landAt(map,p.x,p.y)||Math.hypot(p.x-map.bastion.x,p.y-map.bastion.y)<map.bastion.radius+8||props.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.r+1.4)||points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<8))continue;
   const path=terrainPath(map,map.heroSpawn,p,1.2,true),end=path[path.length-1];
   if(!end||Math.hypot(end.x-p.x,end.y-p.y)>.1)continue;
   points.push({gate,id:def.id,...p});break;
  }
 }
 cache.set(map,points);return points;
}
