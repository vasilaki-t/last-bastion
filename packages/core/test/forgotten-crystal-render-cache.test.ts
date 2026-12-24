import {it,expect} from 'vitest';
import {CRYSTAL_MINES_MAP as map,type CrystalMinesGate} from '../src/forgottenCrystalMinesMap';
import {cmRegionTileDecor,cmTerrainSprite,CM_ALL_GATES} from '../../debug-view/src/forgottenCrystalRenderData';
import {regionTileDecor} from '../../debug-view/src/forgottenRegionDecor';
it('tile metadata matches the uncached real map at every gate state and revisited gate',()=>{
 const generations=[[],['grotto'],['titan'],['grotto','titan'],[]] as CrystalMinesGate[][];
 let first:ReturnType<typeof cmRegionTileDecor>|undefined;
 for(const [i,values] of generations.entries()){
  const gates=new Set(values);
  for(let y=-1;y<=map.height;y++)for(let x=-1;x<=map.width;x++){
   const p={x,y},d=cmRegionTileDecor(p,gates);
   expect(d).toEqual(regionTileDecor(map,p,gates,CM_ALL_GATES));
   const sprite=cmTerrainSprite(p);
   expect(sprite).toEqual(map.trunk(p)?{art:'crystalCluster',fallback:'rock',size:1.7}:map.terrain(p)==='cliff'&&(x*17+y*11)%9<3?{art:'rock',fallback:'rock',size:1.33}:null);
   if(x===39&&y===25){if(i===0)first=d;if(i===4)expect(d).not.toBe(first);}
   if(x>=0&&x<map.width&&y>=0&&y<map.height){expect(cmRegionTileDecor(p,new Set(values))).toBe(d);expect(cmTerrainSprite(p)).toBe(sprite);}
  }
 }
});
