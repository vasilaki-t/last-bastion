import {it,expect} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {paintChaosDeck,chaosRegionTileDecor} from '../../debug-view/src/forgottenChaosRenderData';
type Rect={x:number;y:number;w:number;h:number};
type Direction='n'|'s'|'w'|'e';
const inks=(links:readonly Direction[],mini:boolean)=>{
 const rect={x:11.125,y:25.25,w:19.75,h:13.37},calls:(Rect&{color:string})[]=[];
 const c={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){calls.push({x,y,w,h,color:this.fillStyle});}};
 paintChaosDeck(c,rect,links,mini);
 return {calls,rect};
};
const covered=(r:Rect,x:number,y:number)=>x>=r.x-1e-8&&x<=r.x+r.w+1e-8&&y>=r.y-1e-8&&y<=r.y+r.h+1e-8;
it('all original bridge deck footprints and void non-walkability are unchanged',()=>{
 const all=new Set<ChaosLandsGate>(['rift','god']),g=new Set<ChaosLandsGate>();let bridges=0,linksCount=0,waters=0,checks=0;
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
  const p={x,y},d=chaosRegionTileDecor(p,g),links=map.bridgeLinks(p);
  if(map.terrain(p)==='water'){waters++;expect(map.walkable(p,all)).toBe(false);expect(d.bridge).toEqual([]);expect(inks(d.bridge,false).calls).toEqual([]);}
  if(map.terrain(p)!=='bridge')continue;
  bridges++;linksCount+=links.length;expect(d.bridge).toEqual(links);expect(map.walkable(p,g)).toBe(true);
  for(const mini of [false,true]){
   const {calls,rect}=inks(links,mini);expect(calls.length).toBeGreaterThan(0);
   const hit=(u:number,v:number)=>calls.some(r=>covered(r,rect.x+rect.w*u,rect.y+rect.h*v));
   // Exact old deck union: centre .24–.76 and only the four real linked arms.
   const old=(u:number,v:number)=>u>=.24&&u<=.76&&v>=.24&&v<=.76||links.includes('n')&&u>=.24&&u<=.76&&v<=.24||links.includes('s')&&u>=.24&&u<=.76&&v>=.76||links.includes('w')&&v>=.24&&v<=.76&&u<=.24||links.includes('e')&&v>=.24&&v<=.76&&u>=.76;
   for(let j=0;j<=100;j++)for(let i=0;i<=100;i++){if(hit(i/100,j/100)!==old(i/100,j/100))throw Error('deck geometry changed '+JSON.stringify({p,mini,i,j}));checks++;}
   for(const r of calls)expect(r.x>=rect.x-1e-8&&r.y>=rect.y-1e-8&&r.x+r.w<=rect.x+rect.w+1e-8&&r.y+r.h<=rect.y+rect.h+1e-8).toBe(true);
  }
 }
 expect([bridges,linksCount]).toEqual([53,145]);expect(waters).toBeGreaterThan(500);expect(checks).toBe(1081306);
});
