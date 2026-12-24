import {it,expect} from 'vitest';
import {CURSED_MARSH_MAP as map,type CursedMarshGate} from '../src/forgottenCursedMarshMap';
import {marshRegionTileDecor,marshTerrainSprite} from '../../debug-view/src/forgottenMarshRenderData';
it('cached Marsh topology matches every real tile and bridge arm across every gate generation',()=>{
 const all=new Set<CursedMarshGate>(['crypt','necromancer']);
 const generations=[[],['crypt'],['necromancer'],['crypt','necromancer'],[]] as CursedMarshGate[][];
 let first:ReturnType<typeof marshRegionTileDecor>|undefined;
 for(const [i,values] of generations.entries()){
  const gates=new Set(values);let bridge=0,arms=0;
  for(let y=-1;y<=map.height;y++)for(let x=-1;x<=map.width;x++){
   const p={x,y},d=marshRegionTileDecor(p,gates),art=marshTerrainSprite(p);
   expect(d).toEqual({trunk:map.trunk(p),bridge:map.bridgeLinks(p),locked:map.walkable(p,all)&&!map.walkable(p,gates),terrain:map.terrain(p)});
   const v=(Math.imul(p.x+19,374761393)^Math.imul(p.y+41,668265263))>>>0,roll=(v^(v>>>15))>>>0;expect(art).toEqual(map.trunk(p)?{art:'marshTree',fallback:'tree',size:1.64+(roll%7)*.055,flip:!!((roll>>>7)&1)}:null);
   if(d.bridge.length){bridge++;arms+=d.bridge.length;}
   if(x===38&&y===7){if(i===0)first=d;if(i===4)expect(d).not.toBe(first);}
   if(x>=0&&x<map.width&&y>=0&&y<map.height){expect(marshRegionTileDecor(p,new Set(values))).toBe(d);expect(marshTerrainSprite(p)).toBe(art);}
  }
  expect([bridge,arms]).toEqual([27,71]);
 }
});
