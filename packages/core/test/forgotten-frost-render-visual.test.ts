import assert from 'node:assert/strict';
import {test} from 'vitest';
import {FROST_MOUNTAINS_MAP as M} from '../src/forgottenFrostMountainsMap';
import {FROST_MOB_ART,frostRegionTileDecor,frostTerrainSprite,paintFrostDeck} from '../../debug-view/src/forgottenFrostRenderData';
test('Frost tree variety follows exact trunk and bridge geometry',()=>{
let bridges=0,links=0,trunks=0; const sizes=new Set<number>(),flips=new Set<boolean>();
for(let y=0;y<M.height;y++)for(let x=0;x<M.width;x++){
 const p={x,y},d=frostRegionTileDecor(p,new Set()),a=frostTerrainSprite(p);assert.deepEqual(d.bridge,M.bridgeLinks(p));assert.equal(!!a,M.trunk(p));
 if(a){trunks++;assert.deepEqual(a,frostTerrainSprite(p));sizes.add(a.size);flips.add(!!a.flip);}
 if(d.bridge.length){bridges++;links+=d.bridge.length;const calls:number[][]=[];paintFrostDeck({fillStyle:'',fillRect:(...a:number[])=>calls.push(a)},{x:0,y:0,w:20,h:20},d.bridge,true);assert.equal(calls.length,1+d.bridge.length);for(const [x,y,w,h] of calls)assert(x>=0&&y>=0&&x+w<=20&&y+h<=20);}
}
assert.equal(bridges,12);assert.equal(links,37);assert.equal(trunks,139);assert.equal(sizes.size,7);assert.equal(flips.size,2);assert.equal(new Set(M.spawns.map(m=>FROST_MOB_ART[m.species].art)).size,8);
});
