import {expect,it} from 'vitest';
import {DEAD_FOREST_MAP as m,type DeadForestGate} from '../src/forgottenDeadForestMap';
import {flGridCombatReach} from '../src/forgottenRegionalCombat';
import {DEAD_FOREST_ENT,ENT_PATTERNS,entArena,entEscapeExists,planDeadForestEntStrike,tickDeadForestEntStrike,validateDeadForestEntPending} from '../src/forgottenDeadForestBoss';
it('every planned Ent strike in all actual arena positions has an ordinary-walk escape and canonical saved cells',()=>{
 const gates=new Set<DeadForestGate>(['ent']),g={width:m.width,height:m.height,walkable:(p:{x:number;y:number})=>entArena(p)&&m.walkable(p,gates)};
 const cells=[];for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)if(g.walkable({x,y}))cells.push({x,y});expect(cells).toHaveLength(41);
 let cases=0;const types=new Set<string>();
 for(const p of cells)for(const hero of cells)if(flGridCombatReach(g,p,hero,3))for(const hp of [650,455,454,228,227,1])for(let cycle=0;cycle<4;cycle++){
  const s={hp,p,cycle,pending:null,cd:0},before=JSON.stringify(s),hit=planDeadForestEntStrike(s,hero,gates);expect(hit).not.toBeNull();expect(JSON.stringify(s)).toBe(before);
  const h=hit!;types.add(h.id);expect(validateDeadForestEntPending(JSON.parse(JSON.stringify(h)),gates)).toBe(true);expect(h.cells.every(g.walkable)).toBe(true);expect(entEscapeExists(g,hero,h.cells,Math.floor((ENT_PATTERNS[h.id].windup-1)/3))).toBe(true);cases++;
 }
 expect(cases).toBe(16200);expect(types.size).toBe(3);
});
it('Ent gate and saved attack validation, stun/dodge avoid actual damage; pending never rerolls',()=>{
 const gates=new Set<DeadForestGate>(['ent']),p={x:41,y:5},hero={x:42,y:5},s={hp:650,p,cycle:0,pending:null,cd:0};
 expect(planDeadForestEntStrike(s,hero,new Set())).toBeNull();let pending=planDeadForestEntStrike(s,hero,gates)!;expect(pending.id).toBe('rootNeedle');expect(validateDeadForestEntPending({...pending,left:100},gates)).toBe(false);expect(validateDeadForestEntPending({...pending,cells:[p]},gates)).toBe(false);
 expect(tickDeadForestEntStrike(pending,hero,4,true)).toEqual({pending:null,cd:3,damage:0});
 while(pending.left>1){const step=tickDeadForestEntStrike(pending,hero,4,false);expect(step.damage).toBe(0);pending=step.pending!;}
 expect(tickDeadForestEntStrike(pending,hero,4,false).damage).toBeCloseTo(DEAD_FOREST_ENT.atk*ENT_PATTERNS.rootNeedle.scale/(1+4/12));
 expect(tickDeadForestEntStrike(pending,{x:43,y:5},4,false).damage).toBe(0);expect(m.ready).toBe(false);
});
