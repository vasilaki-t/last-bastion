import {expect,it} from 'vitest';
import {CURSED_MARSH_MAP as M} from '../src/forgottenCursedMarshMap';
import {marshRegionTileDecor,marshTerrainSprite,marshObjectSprite,MARSH_MOB_ART,paintMarshDeck} from '../../debug-view/src/forgottenMarshRenderData';
import {CURSED_MARSH_ART} from '../../debug-view/src/forgottenCursedMarshArt';
it('uses every real bridge and cardinal arm, no decorative crossings or false blockers',()=>{
 let bridges=0,links=0;
 for(let y=0;y<M.height;y++)for(let x=0;x<M.width;x++){const p={x,y},d=marshRegionTileDecor(p,new Set());
 expect(d.bridge).toEqual(M.bridgeLinks(p));expect(!!marshTerrainSprite(p)).toBe(M.trunk(p));
 if(d.bridge.length){bridges++;links+=d.bridge.length;const calls:number[][]=[];const c={fillStyle:'',fillRect:(...a:number[])=>calls.push(a)};paintMarshDeck(c,{x:0,y:0,w:20,h:20},d.bridge,true);expect(calls).toHaveLength(1+d.bridge.length);for(const [x,y,w,h] of calls){expect(x>=0&&y>=0&&x+w<=20&&y+h<=20).toBe(true);}}
 }expect(bridges).toBe(27);expect(links).toBe(71);
});
it('all actual species use distinguishable generated art; no unowned sprite key or closed crypt chest',()=>{
 expect(new Set(M.spawns.map(x=>MARSH_MOB_ART[x.species].art)).size).toBe(8);
 for(const m of M.spawns)expect(CURSED_MARSH_ART[MARSH_MOB_ART[m.species].art]).toMatch(/^data:image\/webp;base64,/);
 expect(marshObjectSprite('marsh:secretChest',new Set())).toBeNull();expect(marshObjectSprite('marsh:secretChest',new Set(['crypt']))).not.toBeNull();
 expect(marshObjectSprite('marsh:reed1',new Set(),true)).toBeNull();expect(M.ready).toBe(true);
});
it('varies real trunk art deterministically without decorating walkable cells',()=>{
 const sizes=new Set<number>(),flips=new Set<boolean>();for(let y=0;y<M.height;y++)for(let x=0;x<M.width;x++){const p={x,y},a=marshTerrainSprite(p);
 expect(a).toEqual(marshTerrainSprite(p));if(a){expect(M.trunk(p)).toBe(true);expect(a.size).toBeGreaterThanOrEqual(1.64);expect(a.size).toBeLessThanOrEqual(1.98);sizes.add(a.size);flips.add(!!a.flip);}}
 expect(sizes.size).toBe(7);expect(flips.size).toBe(2);
});
it('world board details stay entirely inside existing deck union',()=>{
 for(let y=0;y<M.height;y++)for(let x=0;x<M.width;x++){const links=M.bridgeLinks({x,y});if(!links.length)continue;
 const calls:number[][]=[];paintMarshDeck({fillStyle:'',fillRect:(...a:number[])=>calls.push(a)},{x:0,y:0,w:100,h:100},links);
 const base=calls.slice(0,1+links.length);
 for(const [x,y,w,h] of calls.slice(base.length)){
  for(const [px,py] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h],[x+w/2,y+h/2]])expect(base.some(([a,b,c,d])=>px>=a-1e-6&&px<=a+c+1e-6&&py>=b-1e-6&&py<=b+d+1e-6)).toBe(true);
 }
 }
});
