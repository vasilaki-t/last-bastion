import {expect,it} from 'vitest';
import {DEAD_FOREST_MAP as m,type DeadForestGate} from '../src/forgottenDeadForestMap';
import {FL_MOBS,FL_GREEN_KILL_REWARDS,FL_REGIONS,FL_WIDTH,newForgottenLands,flPath,flCombatReach,flWalkable} from '../src/forgottenLands';
import {flGridCombatReach,flGridPath,flResolveKillReward} from '../src/forgottenRegionalCombat';
const key=(p:{x:number;y:number})=>p.x+','+p.y;
function bfs(gates:ReadonlySet<DeadForestGate>,bridges=true){const q=[m.home],seen=new Set([key(m.home)]);for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy};if(!seen.has(key(p))&&m.walkable(p,gates)&&(bridges||m.terrain(p)!=='bridge')){seen.add(key(p));q.push(p);}}return seen;}
it('locked Dead Forest data is distinct, exact gates/bridges and reachable local objectives, not a Green map alias',()=>{
 expect(m.ready).toBe(false);expect(FL_REGIONS.find(r=>r.id==='deadforest')?.ready).toBe(false);expect(FL_WIDTH).toBe(58);expect(m.width).toBe(48);expect(m.height).toBe(34);
 const all=[...m.objects,...m.sites,...m.spawns];expect(new Set(all.map(o=>o.id)).size).toBe(all.length);expect(all.every(o=>o.id.startsWith('deadforest:'))).toBe(true);
 let trunks=0;for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)if(m.trunk({x,y}))trunks++;expect(trunks).toBe(99);
 const none=new Set<DeadForestGate>(),crypt=new Set<DeadForestGate>(['crypt']),both=new Set<DeadForestGate>(['crypt','ent']),a=bfs(none),b=bfs(crypt),c=bfs(both);
 expect([a.size,b.size,c.size,bfs(both,false).size]).toEqual([1035,1060,1101,722]);
 for(const o of all){if(o.id==='deadforest:bastion')continue;expect(c.has(key(o.p)),o.id).toBe(true);}
 expect(a.has(key(m.objects.find(o=>o.id==='deadforest:secretChest')!.p))).toBe(false);
 expect(b.has(key(m.objects.find(o=>o.id==='deadforest:secretChest')!.p))).toBe(true);
 expect(b.has(key(m.spawns.find(o=>o.id==='deadforest:ent')!.p))).toBe(false);
 for(const o of m.sites.filter(o=>o.id.endsWith('Bridge'))){expect(m.terrain(o.p)).toBe('bridge');expect(a.has(key(o.p))).toBe(true);}
 const local={width:m.width,height:m.height,walkable:(p:{x:number;y:number})=>m.walkable(p,both)};const ent=m.spawns.find(o=>o.id==='deadforest:ent')!;expect(flGridPath(local,m.home,ent.p).length).toBeGreaterThan(0);expect(flGridPath(local,ent.p,m.home).length).toBeGreaterThan(0);
});
it('shared grid rejects different-width alias and preserves real Green paths and terrain combat',()=>{
 const g={width:8,height:6,walkable:(p:{x:number;y:number})=>!(p.x===3&&p.y>=1&&p.y<=3)};
 const from={x:2,y:2},to={x:4,y:2};expect(flGridCombatReach(g,from,to,3)).toBe(false);
 const path=flGridPath(g,from,to,3,true);expect(path.length).toBeGreaterThan(0);expect(flGridCombatReach(g,path.at(-1)!,to,3)).toBe(true);expect(flGridPath(g,{x:8,y:0},to)).toEqual([]);
 const s=newForgottenLands();expect(flCombatReach(s,{x:17,y:15},{x:21,y:15},4)).toBe(false);expect(flPath(s,s.hero,{x:8,y:12}).every(p=>flWalkable(p,s))).toBe(true);
});
it('all Green kill rewards explicit, preserve fort loot and hero-earned stats/slot milestones',()=>{
 for(const k of Object.keys(FL_MOBS) as (keyof typeof FL_MOBS)[])for(const earned of [true,false]){const r=flResolveKillReward(FL_MOBS[k],FL_GREEN_KILL_REWARDS[k],earned);expect(r.xp).toBe(FL_MOBS[k].xp);expect(r.gold).toBe(FL_MOBS[k].gold);expect(r.crystals).toBe(['king','guard','hidden'].includes(k)?8:k==='rare'?4:1);expect(r.souls).toBe(earned?(k==='king'?8:k==='hidden'?4:1):0);expect(r.stat).toBe(earned?FL_MOBS[k].stat:null);expect(r.shards).toBe(['king','guard','hidden'].includes(k)?1:0);expect(r.unlockSlots).toBe(k==='king'?2:undefined);}
});
