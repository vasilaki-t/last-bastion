import {it,expect} from 'vitest';
import {FIRE_LANDS_MAP as map,type FireLandsGate} from '../src/forgottenFireLandsMap';
import {flGridCombatReach} from '../src/forgottenRegionalCombat';
import {FIRE_LANDS_DEMON as def,demonArena,demonEscapeExists,planFireDemonStrike,validateFireDemonPending,tickFireDemonStrike} from '../src/forgottenFireLandsBoss';
it('Demon Lord: every reachable warning has real safe ground and canonical save',()=>{
 const gates=new Set<FireLandsGate>(['demon']);
 const grid={width:map.width,height:map.height,walkable:(p:{x:number,y:number})=>map.walkable(p,gates)&&demonArena(p)};
 const cells=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>({x,y}))).flat().filter(grid.walkable);
 const counts:Record<string,number>={};let placements=0;const check=(result:boolean,why:string)=>{if(!result)throw new Error(why);};
 for(const bp of cells)for(const hero of cells)for(const hp of [def.hp,Math.floor(def.hp*.7),Math.floor(def.hp*.7)-1,Math.floor(def.hp*.35),Math.floor(def.hp*.35)-1,1])for(let cycle=0;cycle<15;cycle++){
 const s={hp,p:bp,cycle,pending:null,cd:0},p=planFireDemonStrike(s,hero,gates);
 if(!flGridCombatReach(grid,bp,hero,3)){check(p===null,'out of reach');continue;}
 if(!p)throw new Error('missing strike');placements++;counts[p.id]=(counts[p.id]??0)+1;
 check(validateFireDemonPending(JSON.parse(JSON.stringify(p)),gates,cycle+1),'roundtrip');
 check(!validateFireDemonPending(p,new Set(),cycle+1),'closed warning');
 check(!validateFireDemonPending({...p,left:0},gates,cycle+1),'expired warning');
 check(!validateFireDemonPending({...p,cells:[...p.cells,{x:0,y:0}]},gates,cycle+1),'forged cells');
 check(demonEscapeExists(grid,hero,p.cells,Math.floor((p.left-1)/3)),'no escape');
 check(p.cells.some(q=>q.x===hero.x&&q.y===hero.y),'no trigger footprint');
 const hit=tickFireDemonStrike({...p,left:1},hero,5,false,cycle+1);
 check(hit.damage>0&&hit.pending===null,'unresolved hit');
 check(tickFireDemonStrike({...p,left:1},hero,5,true,cycle+1).damage===(cycle%2===0?0:hit.damage),'stunlock');
 }
 expect(cells).toHaveLength(65);expect(placements).toBe(107190);
 expect(counts).toEqual({emberMark:26202,magmaPool:35568,runeBurst:23820,eruptionRing:21600});
 const s={hp:def.hp,p:{x:44,y:5},cycle:0,pending:null,cd:0};
 expect(planFireDemonStrike(s,{x:44,y:6},new Set())).toBeNull();
 expect(planFireDemonStrike({...s,p:{x:44,y:10}},{x:44,y:12},gates)).toBeNull();
},30000);
