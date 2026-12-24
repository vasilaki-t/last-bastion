import {describe,expect,it} from 'vitest';
import {maps} from '@lb/content';
import {shopGeo} from '../../debug-view/src/env';

describe('classic shop landmarks',()=>{
 it('preserves all authored shops and yields compact single merged role geometry',()=>{
  const snapshot=JSON.stringify(maps);
  const ids=['xp_altar','training','forge','arcane'];
  const signatures=new Set<string>();let totalFaces=0;
  for(const id of ids){
   const g=shopGeo(id);g.computeBoundingBox();
   const {min,max}=g.boundingBox!;
   expect(min.x).toBeGreaterThanOrEqual(-3.66);expect(max.x).toBeLessThanOrEqual(3.46);
   expect(min.z).toBeGreaterThanOrEqual(-2.36);expect(max.z).toBeLessThanOrEqual(3.05);
   expect(min.y).toBeGreaterThan(-.001);expect(max.y).toBeLessThanOrEqual(5.60);
   expect(g.index).toBeNull();expect(g.groups).toHaveLength(0);
   expect(Object.keys(g.attributes).sort()).toEqual(['color','normal','position']);
   for(const k of ['color','normal','position'])expect(Array.from(g.attributes[k].array).every(Number.isFinite)).toBe(true);
   const faces=g.attributes.position.count/3;expect(faces).toBeLessThan(1500);totalFaces+=faces;
   signatures.add(faces+':'+Array.from(g.attributes.color.array.slice(0,18)).join(','));
   g.dispose();
  }
  expect(totalFaces).toBeLessThan(4800);expect(signatures.size).toBe(4);
  expect(JSON.stringify(maps)).toBe(snapshot);
 });
});
