import {it,expect} from 'vitest';
import {CHAOS_LANDS_MAP as map,type ChaosLandsGate} from '../src/forgottenChaosLandsMap';
import {flGridCombatReach} from '../src/forgottenRegionalCombat';
import {CHAOS_LANDS_GOD as def,godArena,godEscapeExists,planChaosGodStrike,validateChaosGodPending,tickChaosGodStrike} from '../src/forgottenChaosLandsBoss';
it('God of Chaos: every reachable warning has real safe ground and canonical save',()=>{
 const gates=new Set<ChaosLandsGate>(['god']);
 const grid={width:map.width,height:map.height,walkable:(p:{x:number,y:number})=>map.walkable(p,gates)&&godArena(p)};
 const cells=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>({x,y}))).flat().filter(grid.walkable);
 const counts:Record<string,number>={};let placements=0;const check=(result:boolean,why:string)=>{if(!result)throw new Error(why);};
 for(const bp of cells)for(const hero of cells)for(const hp of [def.hp,Math.floor(def.hp*.7),Math.floor(def.hp*.7)-1,Math.floor(def.hp*.35),Math.floor(def.hp*.35)-1,1])for(let cycle=0;cycle<15;cycle++){
 const s={hp,p:bp,cycle,pending:null,cd:0},p=planChaosGodStrike(s,hero,gates);
 if(!flGridCombatReach(grid,bp,hero,3)){check(p===null,'out of reach');continue;}
 if(!p)throw new Error('missing strike');check(s.hp===hp,'unannounced regeneration');placements++;counts[p.id]=(counts[p.id]??0)+1;
 check(validateChaosGodPending(JSON.parse(JSON.stringify(p)),gates,cycle+1),'roundtrip');
 check(!validateChaosGodPending(p,new Set(),cycle+1),'closed warning');
 check(!validateChaosGodPending({...p,left:0},gates,cycle+1),'expired warning');
 check(!validateChaosGodPending({...p,cells:[...p.cells,{x:0,y:0}]},gates,cycle+1),'forged cells');
 check(godEscapeExists(grid,hero,p.cells,Math.floor((p.left-1)/3)),'no escape');
 check(p.cells.some(q=>q.x===hero.x&&q.y===hero.y),'no trigger footprint');
 const hit=tickChaosGodStrike({...p,left:1},hero,5,false,cycle+1);
 check(hit.damage>0&&hit.pending===null,'unresolved hit');
 check(tickChaosGodStrike({...p,left:1},hero,5,true,cycle+1).damage===(cycle%2===0?0:hit.damage),'stunlock');
 }
 expect(cells).toHaveLength(109);expect(placements).toBe(193590);
 expect(counts).toEqual({voidSeed:48002,riftBands:51624,collapse:42820,riftQuadrants:51144});
 const s={hp:def.hp,p:{x:47,y:7},cycle:0,pending:null,cd:0};
 expect(planChaosGodStrike(s,{x:47,y:8},new Set())).toBeNull();
 expect(planChaosGodStrike({...s,p:{x:45,y:12}},{x:45,y:14},gates)).toBeNull();
},45000);
