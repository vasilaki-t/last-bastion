import {it,expect} from 'vitest';
import {FROST_MOUNTAINS_MAP as map,type FrostMountainsGate} from '../src/forgottenFrostMountainsMap';
import {flGridCombatReach} from '../src/forgottenRegionalCombat';
import {FROST_MOUNTAINS_DRAGON as def,dragonArena,dragonEscapeExists,planFrostDragonStrike,validateFrostDragonPending,tickFrostDragonStrike} from '../src/forgottenFrostMountainsBoss';
it('Frost dragon: all phases, truthful telegraphs, protected cycles and gate-safe escape',()=>{
 const gates=new Set<FrostMountainsGate>(['lowerPermit','highPermit','boss']);
 const grid={width:map.width,height:map.height,walkable:(p:{x:number,y:number})=>map.walkable(p,gates)&&dragonArena(p)};
 const cells=Array.from({length:map.height},(_,y)=>Array.from({length:map.width},(_,x)=>({x,y}))).flat().filter(grid.walkable);
 const counts:Record<string,number>={};let placements=0;
 const check=(result:boolean,what:string)=>{if(!result)throw new Error(what);};
 for(const bp of cells)for(const hero of cells)for(const hp of [def.hp,Math.floor(def.hp*.7),Math.floor(def.hp*.7)-1,Math.floor(def.hp*.35),Math.floor(def.hp*.35)-1,1])for(let cycle=0;cycle<15;cycle++){
  const s={hp,p:bp,cycle,pending:null,cd:0},p=planFrostDragonStrike(s,hero,gates);
  if(!flGridCombatReach(grid,bp,hero,3)){check(p===null,'out-of-reach warning');continue;}
  if(!p)throw new Error('missing warning');placements++;counts[p.id]=(counts[p.id]??0)+1;
  check(validateFrostDragonPending(JSON.parse(JSON.stringify(p)),gates,cycle+1),'pending reload');
  check(!validateFrostDragonPending(p,new Set(),cycle+1),'closed pending');
  check(!validateFrostDragonPending({...p,left:0},gates,cycle+1),'expired pending');
  check(!validateFrostDragonPending({...p,cells:[...p.cells,{x:0,y:0}]},gates,cycle+1),'forged footprint');
  check(dragonEscapeExists(grid,hero,p.cells,Math.floor((p.left-1)/3)),'no escape');
  check(p.cells.some(q=>q.x===hero.x&&q.y===hero.y),'warning misses trigger point');
  const hit=tickFrostDragonStrike({...p,left:1},hero,5,false,cycle+1);
  check(hit.damage>0&&hit.pending===null,'strike does not resolve');
  const stun=tickFrostDragonStrike({...p,left:1},hero,5,true,cycle+1);
  check(stun.damage===(cycle%2===0?0:hit.damage),'stunlock guard');
 }
 expect(cells).toHaveLength(51);expect(placements).toBe(78210);
 expect(counts).toEqual({iceShard:36014,breathE:7416,diveRow:12166,diveColumn:5214,tailSweep:4104,breathS:3528,breathW:6192,breathN:3576});
 const s={hp:def.hp,p:{x:42,y:4},cycle:0,pending:null,cd:0},p={x:42,y:5};
 const missing: FrostMountainsGate[][]=[[],['boss'],['boss','lowerPermit'],['highPermit','boss'],['highPermit','lowerPermit']];
 for(const gs of missing)expect(planFrostDragonStrike(s,p,new Set(gs))).toBeNull();
 expect(planFrostDragonStrike({...s,p:{x:41,y:6}},{x:41,y:8},gates)).toBeNull();
},30000);
